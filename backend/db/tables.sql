CREATE TABLE public.users (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.readings (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES public.users(id),
    reading_date DATE NOT NULL CHECK (reading_date <= CURRENT_DATE),
    time_slot TEXT NOT NULL CHECK (time_slot IN (
        'morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner'
    )),
    glucose_value NUMERIC NOT NULL CHECK (
        glucose_value BETWEEN 40 AND 600
        AND glucose_value = TRUNC(glucose_value)
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Four allowed slots, each usable once per user per day.
    UNIQUE (user_id, reading_date, time_slot)
);
