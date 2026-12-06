-- Queue parent WhatsApp notifications for kiosk and face-recognition IN/OUT events.
-- Actual delivery remains controlled by the existing Communication Centre/provider.
CREATE OR REPLACE FUNCTION public.queue_student_attendance_event_whatsapp()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_phone text;
  v_name text;
  v_parent_id uuid;
  v_event_key text;
  v_direction_label text;
  v_key text;
BEGIN
  IF NEW.direction NOT IN ('in','out') THEN
    RETURN NEW;
  END IF;

  SELECT s.name, p.id, coalesce(p.whatsapp_phone, p.phone)
    INTO v_name, v_parent_id, v_phone
  FROM public.students s
  LEFT JOIN public.parents p ON p.id = s.parent_id
  WHERE s.id = NEW.student_id;

  IF v_phone IS NULL OR btrim(v_phone) = '' THEN
    RETURN NEW;
  END IF;

  v_event_key := CASE WHEN NEW.direction = 'in' THEN 'student_checkin' ELSE 'student_checkout' END;
  v_direction_label := CASE WHEN NEW.direction = 'in' THEN 'checked in' ELSE 'checked out' END;
  v_key := 'student_attendance_event:' || NEW.id::text;

  INSERT INTO public.communication_queue (
    event_key, channel, recipient_type, recipient_name, recipient_phone,
    parent_id, student_id, message, status, requires_approval,
    idempotency_key, template_params
  )
  VALUES (
    v_event_key, 'whatsapp', 'parent', v_name, v_phone,
    v_parent_id, NEW.student_id,
    'Attendance update: ' || v_name || ' ' || v_direction_label ||
      ' at Ramanujan Academy on ' ||
      to_char(NEW.occurred_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY, HH12:MI AM') || '.',
    'pending', false, v_key,
    jsonb_build_object(
      'student_name', v_name,
      'direction', NEW.direction,
      'attendance_time', NEW.occurred_at,
      'branch', NEW.branch,
      'method', NEW.method
    )
  )
  ON CONFLICT (idempotency_key) WHERE idempotency_key IS NOT NULL DO NOTHING;

  PERFORM public.enqueue_automation_event(
    v_event_key,
    'student_attendance_events',
    NEW.id,
    NEW.student_id,
    jsonb_build_object('direction', NEW.direction, 'occurred_at', NEW.occurred_at, 'method', NEW.method)
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_queue_student_attendance_event_whatsapp
  ON public.student_attendance_events;

CREATE TRIGGER trg_queue_student_attendance_event_whatsapp
AFTER INSERT ON public.student_attendance_events
FOR EACH ROW
EXECUTE FUNCTION public.queue_student_attendance_event_whatsapp();
