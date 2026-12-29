drop policy "Anyone can submit an intercessor commitment" on public.intercessor_commitments;
create policy "Anyone can submit an intercessor commitment" on public.intercessor_commitments
for insert to anon, authenticated with check (
  status = 'new' and admin_note is null and reviewed_at is null
  and latitude is null and longitude is null
  and cardinality(commitment_days) <= 7
  and commitment_days <@ array['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']::text[]
);
