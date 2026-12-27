# 10K or pay

Three friends, 10,000 steps, every day of 2027.

1. **Database:** in a new Supabase project, open SQL Editor, paste all of `supabase/schema.sql` and click Run. The table at the bottom shows each person's private code. Send each code only to its owner. Then run `supabase/banter.sql` the same way to add the Banter tab.
2. **Keys:** put the Project URL and publishable key in `config.js`. Never use the secret or service_role key.
3. **Website:** in GitHub, Settings > Pages > Deploy from a branch > `main`, `/ (root)`.
4. **Phones:** open the site in Safari, Share > Add to Home Screen, open it from there and enter your code.
5. **Apple Health:** follow the steps on the app's You tab.

Lost a code? Run `select name, code from strut.members;` in the SQL Editor.
New code? Run `update strut.members set code = default where id = 'claire';`
