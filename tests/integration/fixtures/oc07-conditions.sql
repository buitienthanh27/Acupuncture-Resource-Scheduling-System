-- Disposable web workspace only. No diagnosis, treatment or overlap approval is implied.
INSERT INTO condition_groups(id, code, name) VALUES
  (gen_random_uuid(), 'NHOM_CO', 'Cổ'),
  (gen_random_uuid(), 'NHOM_VAI_GAY', 'Vai gáy'),
  (gen_random_uuid(), 'NHOM_LUNG', 'Lưng'),
  (gen_random_uuid(), 'NHOM_CHAN', 'Chân'),
  (gen_random_uuid(), 'NHOM_TAI_BIEN', 'Tai biến');

INSERT INTO condition_details(id, group_id, code, name)
SELECT gen_random_uuid(), g.id, d.code, d.name
FROM condition_groups g
CROSS JOIN (VALUES ('DAU_CO', 'Đau cổ'), ('MOI_CO', 'Mỏi cổ')) d(code, name)
WHERE g.code = 'NHOM_CO';
