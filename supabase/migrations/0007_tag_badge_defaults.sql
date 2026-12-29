update public.tags
set color = '#f4c542', icon = 'crown'
where name::text = 'owner' and color = '#ffe21a' and icon = 'none';

update public.tags
set color = '#8b5cf6', icon = 'shield'
where name::text = 'sub-owner' and color = '#ffe21a' and icon = 'none';
