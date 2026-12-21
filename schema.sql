-- JICC — schema สำหรับระบบใหม่ (PostgreSQL)
-- อ้างอิง docs/data-model.md
-- ข้อมูลตั้งต้นสร้างด้วย docs/import/import_xlsx.py

-- ---------------------------------------------------------------
-- Users
-- ---------------------------------------------------------------
CREATE TABLE app_user (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username       text NOT NULL UNIQUE,
    password_hash  text NOT NULL,
    display_name   text NOT NULL,
    role           text NOT NULL DEFAULT 'editor' CHECK (role IN ('admin', 'editor', 'viewer')),
    is_active      boolean NOT NULL DEFAULT true,
    created_at     timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------
-- Lookup tables: ตัวเลือกมาตรฐานในฟอร์ม "English (ไทย)"
-- ---------------------------------------------------------------
CREATE TABLE work_area (
    id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name_en text NOT NULL UNIQUE, name_th text,
    country text NOT NULL CHECK (country IN ('Thailand', 'Myanmar')),
    sort_order int NOT NULL DEFAULT 0, is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE target_group        (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name_en text NOT NULL UNIQUE, name_th text, sort_order int NOT NULL DEFAULT 0, is_active boolean NOT NULL DEFAULT true);
CREATE TABLE disease_group       (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name_en text NOT NULL UNIQUE, name_th text, sort_order int NOT NULL DEFAULT 0, is_active boolean NOT NULL DEFAULT true);
-- scope = "Scope" ของการประชุม และ "Roles & Responsibilities" ของเครือข่าย (ตัวเลือกชุดเดียวกัน)
CREATE TABLE scope               (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name_en text NOT NULL UNIQUE, name_th text, sort_order int NOT NULL DEFAULT 0, is_active boolean NOT NULL DEFAULT true);
CREATE TABLE meeting_format      (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name_en text NOT NULL UNIQUE, name_th text, sort_order int NOT NULL DEFAULT 0, is_active boolean NOT NULL DEFAULT true);
CREATE TABLE meeting_duration    (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name_en text NOT NULL UNIQUE, name_th text, sort_order int NOT NULL DEFAULT 0, is_active boolean NOT NULL DEFAULT true);
CREATE TABLE agreement_type      (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name_en text NOT NULL UNIQUE, name_th text, sort_order int NOT NULL DEFAULT 0, is_active boolean NOT NULL DEFAULT true);
CREATE TABLE topic_collaboration (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name_en text NOT NULL UNIQUE, name_th text, sort_order int NOT NULL DEFAULT 0, is_active boolean NOT NULL DEFAULT true);
CREATE TABLE invite_mechanism    (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name_en text NOT NULL UNIQUE, name_th text, sort_order int NOT NULL DEFAULT 0, is_active boolean NOT NULL DEFAULT true);

CREATE TABLE organization_type (
    id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name_en text NOT NULL UNIQUE, name_th text,
    is_other   boolean NOT NULL DEFAULT false,  -- "Other": ข้อความที่กรอกเองอยู่ใน other_answers
    map_color  text,                            -- สีหมุดบนแผนที่ Dashboard
    sort_order int NOT NULL DEFAULT 0, is_active boolean NOT NULL DEFAULT true
);

-- รายชื่อหน่วยงานที่ใช้เลือก "ผู้จัดประชุม" / "ผู้เข้าร่วมประชุม" / "ผู้ร่วมทำข้อตกลง"
CREATE TABLE organization (
    id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name_en text NOT NULL UNIQUE, name_th text,
    organization_type_id int REFERENCES organization_type(id),
    contact_id bigint,                          -- ผูกกับโปรไฟล์เครือข่าย (ถ้ามี), FK ด้านล่าง
    sort_order int NOT NULL DEFAULT 0, is_active boolean NOT NULL DEFAULT true
);

-- ---------------------------------------------------------------
-- Meeting  (Form2_JICC_Border Health Meeting)
-- ---------------------------------------------------------------
CREATE TABLE meeting (
    id                   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    meeting_name         text NOT NULL,
    meeting_date         date NOT NULL,
    meeting_format_id    int  NOT NULL REFERENCES meeting_format(id),
    meeting_duration_id  int  NOT NULL REFERENCES meeting_duration(id),
    organizer_type_id    int  REFERENCES organization_type(id),
    organizer_id         int  REFERENCES organization(id),
    organizer_other      text,                 -- ผู้จัดที่ไม่อยู่ในรายการ
    participants_number  int  CHECK (participants_number >= 0),
    objective            text NOT NULL,        -- ฟอร์มเป็นข้อความอิสระ
    conclusion           text,
    remark               text,
    other_answers        jsonb NOT NULL DEFAULT '{}'::jsonb,  -- คำตอบ "อื่น ๆ" รายฟิลด์ เช่น {"work_area": "..."}
    submitted_by_email   text,
    submitted_at         timestamptz,
    created_by           bigint REFERENCES app_user(id),
    created_at           timestamptz NOT NULL DEFAULT now(),
    updated_at           timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX meeting_date_idx ON meeting (meeting_date);

CREATE TABLE meeting_participant    (meeting_id bigint REFERENCES meeting(id) ON DELETE CASCADE, organization_id  int REFERENCES organization(id),  PRIMARY KEY (meeting_id, organization_id));
CREATE TABLE meeting_work_area      (meeting_id bigint REFERENCES meeting(id) ON DELETE CASCADE, work_area_id     int REFERENCES work_area(id),     PRIMARY KEY (meeting_id, work_area_id));
CREATE TABLE meeting_target_group   (meeting_id bigint REFERENCES meeting(id) ON DELETE CASCADE, target_group_id  int REFERENCES target_group(id),  PRIMARY KEY (meeting_id, target_group_id));
CREATE TABLE meeting_disease_group  (meeting_id bigint REFERENCES meeting(id) ON DELETE CASCADE, disease_group_id int REFERENCES disease_group(id), PRIMARY KEY (meeting_id, disease_group_id));
CREATE TABLE meeting_scope          (meeting_id bigint REFERENCES meeting(id) ON DELETE CASCADE, scope_id         int REFERENCES scope(id),         PRIMARY KEY (meeting_id, scope_id));

-- ---------------------------------------------------------------
-- Agreement (MoU / MoA) — ยังไม่มีข้อมูลตั้งต้น
-- ---------------------------------------------------------------
CREATE TABLE agreement (
    id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    agreement_type_id  int  NOT NULL REFERENCES agreement_type(id),
    title              text NOT NULL,
    start_date         date NOT NULL,
    end_date           date,
    other_answers      jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_by         bigint REFERENCES app_user(id),
    created_at         timestamptz NOT NULL DEFAULT now(),
    updated_at         timestamptz NOT NULL DEFAULT now(),
    CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE TABLE agreement_party         (agreement_id bigint REFERENCES agreement(id) ON DELETE CASCADE, organization_id  int REFERENCES organization(id),  PRIMARY KEY (agreement_id, organization_id));
CREATE TABLE agreement_work_area     (agreement_id bigint REFERENCES agreement(id) ON DELETE CASCADE, work_area_id     int REFERENCES work_area(id),     PRIMARY KEY (agreement_id, work_area_id));
CREATE TABLE agreement_target_group  (agreement_id bigint REFERENCES agreement(id) ON DELETE CASCADE, target_group_id  int REFERENCES target_group(id),  PRIMARY KEY (agreement_id, target_group_id));
CREATE TABLE agreement_disease_group (agreement_id bigint REFERENCES agreement(id) ON DELETE CASCADE, disease_group_id int REFERENCES disease_group(id), PRIMARY KEY (agreement_id, disease_group_id));
CREATE TABLE agreement_scope         (agreement_id bigint REFERENCES agreement(id) ON DELETE CASCADE, scope_id         int REFERENCES scope(id),         PRIMARY KEY (agreement_id, scope_id));

-- ---------------------------------------------------------------
-- Contact — Border Health Network  (JICC_Contact Information)
-- ---------------------------------------------------------------
CREATE TABLE contact (
    id                    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name_th               text,
    abbr_th               text,
    name_en               text NOT NULL,
    abbr_en               text,
    organization_type_id  int NOT NULL REFERENCES organization_type(id),
    address               text,
    phone                 text,
    email                 text,
    website               text,                -- เพิ่มในฟอร์มรุ่น 2026
    latitude              numeric(9,6) CHECK (latitude  BETWEEN -90  AND 90),
    longitude             numeric(9,6) CHECK (longitude BETWEEN -180 AND 180),
    role_detail           text,                -- รายละเอียดหน้าที่และความรับผิดชอบ
    want_gov_help         text,                -- อยากให้หน่วยงานภาครัฐช่วย
    want_to_support_gov   text,                -- อยากช่วยเหลือหน่วยงานภาครัฐ
    other_answers         jsonb NOT NULL DEFAULT '{}'::jsonb,
    form_version          smallint,            -- 1 = Form Responses 1 (2024), 2 = Form Responses 2 (2026)
    submitted_at          timestamptz,
    created_by            bigint REFERENCES app_user(id),
    created_at            timestamptz NOT NULL DEFAULT now(),
    updated_at            timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE organization ADD FOREIGN KEY (contact_id) REFERENCES contact(id) ON DELETE SET NULL;

CREATE TABLE contact_person (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    contact_id  bigint NOT NULL REFERENCES contact(id) ON DELETE CASCADE,
    role        text NOT NULL CHECK (role IN ('primary', 'secondary')),
    name_th     text,
    name_en     text,
    phone       text,
    email       text,
    line_id     text,
    UNIQUE (contact_id, role)
);

CREATE TABLE contact_scope            (contact_id bigint REFERENCES contact(id) ON DELETE CASCADE, scope_id               int REFERENCES scope(id),               PRIMARY KEY (contact_id, scope_id));
CREATE TABLE contact_topic            (contact_id bigint REFERENCES contact(id) ON DELETE CASCADE, topic_collaboration_id int REFERENCES topic_collaboration(id), PRIMARY KEY (contact_id, topic_collaboration_id));
CREATE TABLE contact_invite_mechanism (contact_id bigint REFERENCES contact(id) ON DELETE CASCADE, invite_mechanism_id    int REFERENCES invite_mechanism(id),    PRIMARY KEY (contact_id, invite_mechanism_id));
CREATE TABLE contact_work_area        (contact_id bigint REFERENCES contact(id) ON DELETE CASCADE, work_area_id     int REFERENCES work_area(id),     PRIMARY KEY (contact_id, work_area_id));
CREATE TABLE contact_target_group     (contact_id bigint REFERENCES contact(id) ON DELETE CASCADE, target_group_id  int REFERENCES target_group(id),  PRIMARY KEY (contact_id, target_group_id));
CREATE TABLE contact_disease_group    (contact_id bigint REFERENCES contact(id) ON DELETE CASCADE, disease_group_id int REFERENCES disease_group(id), PRIMARY KEY (contact_id, disease_group_id));

-- ---------------------------------------------------------------
-- Attachments: ไฟล์ที่อัปโหลดเอง หรือ ลิงก์ภายนอก (Google Drive จากฟอร์ม)
-- ---------------------------------------------------------------
CREATE TABLE attachment (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    meeting_id     bigint REFERENCES meeting(id)   ON DELETE CASCADE,
    agreement_id   bigint REFERENCES agreement(id) ON DELETE CASCADE,
    kind           text NOT NULL CHECK (kind IN ('conclusion_file', 'image', 'agreement_file')),
    storage_key    text,
    url            text,
    original_name  text,
    mime_type      text,
    size_bytes     bigint,
    uploaded_by    bigint REFERENCES app_user(id),
    uploaded_at    timestamptz NOT NULL DEFAULT now(),
    CHECK (num_nonnulls(meeting_id, agreement_id) = 1),
    CHECK (num_nonnulls(storage_key, url) >= 1)
);
