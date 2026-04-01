
-- Insert Users
INSERT INTO Users (id, name, email, password, role, department, public_key, secret_key, is_active, last_login, createdAt, updatedAt) VALUES (1, 'Admin', 'admin@spsconnect.com', '$2b$10$EjQMBeAgtq/KimDZw/tsNeWuK8LORU3BL2zFUf.6ZJZKwmj6pTlgO', 'admin', 'IT', NULL, NULL, undefined, NULL, '2026-03-10T09:28:31.459Z', '2026-03-10T15:13:05.775Z');
INSERT INTO Users (id, name, email, password, role, department, public_key, secret_key, is_active, last_login, createdAt, updatedAt) VALUES (2, 'John Doe', 'john@example.com', '$2b$10$614U8zNIPZRyZZa5TVD.puJIWYKXK8HvFd3RZjgfad0v9tOHGMVcq', 'user', 'Engineering', NULL, NULL, undefined, NULL, '2026-03-10T09:29:31.429Z', '2026-03-10T09:29:31.429Z');
INSERT INTO Users (id, name, email, password, role, department, public_key, secret_key, is_active, last_login, createdAt, updatedAt) VALUES (3, 'Jane Smith', 'jane@example.com', '$2b$10$8OWQJSxhn0/6BlpKPhHikOOl/TTEoNIiTULOBHX541BiD3X2lRQom', 'user', 'Marketing', NULL, NULL, undefined, NULL, '2026-03-10T09:29:31.598Z', '2026-03-10T09:29:31.598Z');
INSERT INTO Users (id, name, email, password, role, department, public_key, secret_key, is_active, last_login, createdAt, updatedAt) VALUES (4, 'Bob Johnson', 'bob@example.com', '$2b$10$JoDPefBFo6h9ztBLsyJzk.L.b55lgysnaX9fU3CtFuR3JeyzRi74G', 'dept_head', 'HR', NULL, NULL, undefined, NULL, '2026-03-10T09:29:31.768Z', '2026-03-10T09:29:31.768Z');

-- Insert Channels
INSERT INTO Channels (channel_id, name, department, created_by, is_active, createdAt, updatedAt) VALUES (1, 'General', 'All', 1, undefined, '2026-03-10T09:28:31.802Z', '2026-03-10T09:28:31.802Z');
INSERT INTO Channels (channel_id, name, department, created_by, is_active, createdAt, updatedAt) VALUES (2, 'Announcements', 'All', 1, undefined, '2026-03-10T09:28:31.906Z', '2026-03-10T09:28:31.906Z');
INSERT INTO Channels (channel_id, name, department, created_by, is_active, createdAt, updatedAt) VALUES (3, 'Random', 'All', 1, undefined, '2026-03-10T09:28:32.004Z', '2026-03-10T09:28:32.004Z');

-- Insert Messages
INSERT INTO Messages (id, sender_id, receiver_id, channel_id, content, encrypted, attachment_url, type, timestamp, isDeleted) VALUES (1, 4, NULL, 1, 'Hi all', false, NULL, 'text', '2026-03-10T14:37:58.540Z', false);
