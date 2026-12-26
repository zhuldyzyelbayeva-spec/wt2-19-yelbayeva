CREATE TABLE IF NOT EXISTS companies (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name varchar(100) NOT NULL UNIQUE CHECK (length(trim(name)) >= 2),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS vacancies (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id uuid NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
    title varchar(100) NOT NULL CHECK (length(trim(title)) >= 2),
    city varchar(80) NOT NULL CHECK (length(trim(city)) >= 2),
    employment varchar(20) NOT NULL CHECK (employment IN ('full-time', 'part-time', 'internship')),
    salary_from integer NOT NULL CHECK (salary_from BETWEEN 0 AND 100000000),
    salary_to integer NOT NULL CHECK (salary_to BETWEEN salary_from AND 100000000),
    currency varchar(3) NOT NULL DEFAULT 'KZT' CHECK (currency IN ('KZT', 'EUR')),
    remote boolean NOT NULL,
    deadline date NOT NULL,
    application_count integer NOT NULL DEFAULT 0 CHECK (application_count >= 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (company_id, title, city)
);

CREATE TABLE IF NOT EXISTS applications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    vacancy_id uuid NOT NULL REFERENCES vacancies(id) ON DELETE RESTRICT,
    candidate_email varchar(254) NOT NULL CHECK (candidate_email = lower(candidate_email) AND position('@' in candidate_email) > 1),
    status varchar(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'withdrawn')),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (vacancy_id, candidate_email)
);

CREATE INDEX IF NOT EXISTS vacancies_company_idx ON vacancies(company_id);
CREATE INDEX IF NOT EXISTS vacancies_title_idx ON vacancies(title);
CREATE INDEX IF NOT EXISTS applications_vacancy_idx ON applications(vacancy_id);
CREATE INDEX IF NOT EXISTS applications_candidate_idx ON applications(candidate_email);
