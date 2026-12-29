-- 10K or pay: adds Becks. Paste into Supabase > SQL Editor and click Run.
-- Nobody else's code or steps change. Safe to run again. The result shows her private code.
insert into strut.members (id, name, sort) values ('becks', 'Becks', 4) on conflict (id) do nothing;
select name, substr(code,1,5) || '-' || substr(code,6) as private_code from strut.members where id = 'becks';
