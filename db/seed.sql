INSERT INTO companies (id, name) VALUES
('8f5a2c2a-6d9c-5eda-b7bb-6371bc86fe4b', 'Qadam Digital'),
('93628906-d7b5-57d5-afb0-57e5bef445d7', 'Zhuldyz Yelbayeva Design Studio'),
('a35db04c-6aa8-5fe1-a79a-8d8c5bca4a7c', 'TestCraft Lab'),
('72b7985d-5a09-59bc-8dcf-f400870d172a', 'Ornek Studio'),
('1b45351b-f666-548a-80a3-2d0ed058264b', 'Steppe Systems'),
('975abae1-32fb-5175-8822-6bc7f4282e72', 'Bilik Analytics'),
('b061a66e-076d-5ad7-98fd-2ac94c9b3030', 'Alem Tech Services'),
('0fb8afee-3268-5226-9e0d-24a3e3157623', 'Tulpar Apps'),
('b4f777bb-d4a1-5e9c-bdfd-61dec1b33587', 'Digital Bridge Studio'),
('e53c3e7d-2e02-5adc-879f-8bce9be444ae', 'Qanat Cloud')
ON CONFLICT (id) DO NOTHING;

INSERT INTO vacancies (id, company_id, title, city, employment, salary_from, salary_to, currency, remote, deadline) VALUES
('5ad4a47a-3e13-4a65-bfbf-e12bc053becf', '8f5a2c2a-6d9c-5eda-b7bb-6371bc86fe4b', 'Junior Frontend Developer', 'Astana', 'full-time', 280000, 420000, 'KZT', false, CURRENT_DATE + 90),
('011bb876-59f0-4c49-89c2-5d5ae61c1e77', '93628906-d7b5-57d5-afb0-57e5bef445d7', 'Software Engineering Intern', 'Astana', 'internship', 100000, 160000, 'KZT', true, CURRENT_DATE + 95),
('4216a3df-797a-4016-8ee3-3f519f4634e9', 'a35db04c-6aa8-5fe1-a79a-8d8c5bca4a7c', 'QA Automation Intern', 'Almaty', 'internship', 120000, 190000, 'KZT', false, CURRENT_DATE + 100),
('792038a1-fe1d-4a41-ac62-8462f23f4964', '72b7985d-5a09-59bc-8dcf-f400870d172a', 'UX/UI Designer', 'Almaty', 'part-time', 180000, 260000, 'KZT', true, CURRENT_DATE + 105),
('c7a7cc86-1a4a-4c95-bd41-d2903d376b7c', '1b45351b-f666-548a-80a3-2d0ed058264b', 'Backend Node.js Developer', 'Astana', 'full-time', 450000, 700000, 'KZT', true, CURRENT_DATE + 110),
('345fbb4f-0e9d-441e-ad1f-fa0dca5b28ae', '975abae1-32fb-5175-8822-6bc7f4282e72', 'Data Analyst Intern', 'Karaganda', 'internship', 140000, 210000, 'KZT', false, CURRENT_DATE + 115),
('8782f66d-81bf-4063-8160-e50459a25cca', 'b061a66e-076d-5ad7-98fd-2ac94c9b3030', 'IT Support Specialist', 'Taldykorgan', 'full-time', 230000, 340000, 'KZT', false, CURRENT_DATE + 120),
('1166e8bf-2154-4eed-8dd5-12687c068f10', '0fb8afee-3268-5226-9e0d-24a3e3157623', 'Mobile App Developer', 'Almaty', 'full-time', 400000, 620000, 'KZT', true, CURRENT_DATE + 125),
('f85b0b8b-b8be-491d-af29-649e487f3655', 'b4f777bb-d4a1-5e9c-bdfd-61dec1b33587', 'Technical Content Writer', 'Astana', 'part-time', 130000, 240000, 'KZT', true, CURRENT_DATE + 130),
('5a03fb7f-2018-4639-ab0b-c5f2a7ba856b', 'e53c3e7d-2e02-5adc-879f-8bce9be444ae', 'Junior DevOps Engineer', 'Shymkent', 'full-time', 1800, 2500, 'EUR', false, CURRENT_DATE + 135)
ON CONFLICT (id) DO NOTHING;

INSERT INTO applications (id, vacancy_id, candidate_email, status) VALUES
('63f5729a-31f5-5b33-937d-76e75bbf9a75', '5ad4a47a-3e13-4a65-bfbf-e12bc053becf', 'zhuldyz@example.com', 'pending'),
('c4cd5b62-749a-53f2-848e-aa11c5483c1c', '5ad4a47a-3e13-4a65-bfbf-e12bc053becf', 'aisha@example.com', 'accepted'),
('59535605-5c7a-5529-b59f-c8a55356d866', '011bb876-59f0-4c49-89c2-5d5ae61c1e77', 'zhuldyz@example.com', 'pending'),
('ddc419e8-198c-5747-bb15-eda3611dd505', '4216a3df-797a-4016-8ee3-3f519f4634e9', 'daniel@example.com', 'rejected'),
('48de7e01-8f5f-55ca-afc4-88a2579977ac', '792038a1-fe1d-4a41-ac62-8462f23f4964', 'aisha@example.com', 'pending'),
('d20b3877-ea80-51c8-b093-2b1b5061cf05', 'c7a7cc86-1a4a-4c95-bd41-d2903d376b7c', 'miras@example.com', 'withdrawn')
ON CONFLICT (vacancy_id, candidate_email) DO NOTHING;

UPDATE vacancies v SET application_count = (SELECT count(*) FROM applications a WHERE a.vacancy_id = v.id);
