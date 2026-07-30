-- Sallii toistomäärän tallentamisen vaihteluvälinä (esim. "6-8") pelkän kokonaisluvun sijaan.
alter table program_exercises alter column reps type text using reps::text;
alter table program_exercises alter column reps set default '10';
