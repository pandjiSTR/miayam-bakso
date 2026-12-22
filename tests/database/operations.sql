\echo Jadwal WIB, jeda, stok massal dan rekap
savepoint operations;
do $$
declare
  a uuid := pg_temp.owner();
  s private.store_settings;
  ids jsonb := (select jsonb_agg(id) from private.products where archived_at is null);
  before_count int := (select count(*) from private.products where available);
begin
  update private.store_settings set thanks='Pesan lama';
  assert not ((api.get_catalog('{}')->'store') ? 'thanks');
  assert not ((api.save_settings('{"action":"read"}',a)->'store') ? 'thanks');
  assert private.thread(gen_random_uuid())#>'{shop,thanks}'='null'::jsonb;
  begin
    perform api.save_settings('{"action":"receipt","thanks":"Pesan baru"}',a);
    assert false, 'Pengaturan struk seharusnya ditolak';
  exception when raise_exception then
    assert sqlerrm='Tindakan pengaturan tidak tersedia.';
  end;
  assert (select thanks='Pesan lama' from private.store_settings);
  perform api.save_settings('{"action":"calendar","hours":{"1":"off","2026-12-21":"09:00-12:00"}}',a);
  select * into s from private.store_settings;
  s.mode:='scheduled';
  assert private.open_at(s,'2026-12-21 09:00+07');
  assert not private.open_at(s,'2026-12-21 12:00+07');
  assert not private.open_at(s,'2026-12-28 09:00+07');
  begin
    perform api.save_settings('{"action":"calendar","hours":{"1":"18:00-11:00"}}',a);
    assert false;
  exception when raise_exception then null; end;
  perform api.save_settings('{"action":"pause","duration":"30","reason":"Istirahat"}',a);
  select * into s from private.store_settings;
  s.mode:='open';
  assert not private.open_at(s,now());
  assert private.open_at(s,now()+interval '31 minutes');
  assert api.get_catalog('{}')#>>'{store,pause_reason}'='Istirahat';
  perform api.save_settings('{"action":"pause","duration":"resume"}',a);
  assert api.get_catalog('{}')#>>'{store,pause_reason}' is null;
  begin
    perform api.save_catalog(jsonb_build_object('action','bulk','ids',ids||to_jsonb(gen_random_uuid()),'available',false),a);
    assert false;
  exception when raise_exception then null; end;
  assert before_count=(select count(*) from private.products where available);
  perform api.save_catalog(jsonb_build_object('action','bulk','ids',ids,'available',false),a);
  assert not exists(select from private.products where available and archived_at is null);
  assert api.save_settings('{"action":"cash"}',a) ? 'total';
  assert jsonb_array_length(api.save_settings('{"action":"activity"}',a))>0;
  assert not has_table_privilege('authenticated','private.management_log','select');
end
$$;
rollback to operations;
