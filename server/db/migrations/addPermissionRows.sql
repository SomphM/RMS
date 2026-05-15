-- =============================================================
-- RMS Migration: Add missing permission rows
-- Safe to re-run: MERGE will insert-or-skip
-- =============================================================

-- Ensure admin has dashboard, permissions, reports modules
MERGE [dbo].[RMS_UserPermissions] AS t
USING (VALUES
  ('admin', 'dashboard',   1, 1, 1),
  ('admin', 'permissions', 1, 1, 1),
  ('admin', 'reports',     1, 1, 1)
) AS s([Role],[Module],[CanView],[CanUpload],[CanApprove])
ON t.[Role] = s.[Role] AND t.[Module] = s.[Module]
WHEN MATCHED THEN
  UPDATE SET CanView=s.[CanView], CanUpload=s.[CanUpload], CanApprove=s.[CanApprove]
WHEN NOT MATCHED THEN
  INSERT ([Role],[Module],[CanView],[CanUpload],[CanApprove])
  VALUES (s.[Role], s.[Module], s.[CanView], s.[CanUpload], s.[CanApprove]);
GO

-- Also ensure manager/staff have dashboard view
MERGE [dbo].[RMS_UserPermissions] AS t
USING (VALUES
  ('manager', 'dashboard', 1, 0, 0),
  ('staff',   'dashboard', 1, 0, 0),
  ('viewer',  'dashboard', 1, 0, 0)
) AS s([Role],[Module],[CanView],[CanUpload],[CanApprove])
ON t.[Role] = s.[Role] AND t.[Module] = s.[Module]
WHEN NOT MATCHED THEN
  INSERT ([Role],[Module],[CanView],[CanUpload],[CanApprove])
  VALUES (s.[Role], s.[Module], s.[CanView], s.[CanUpload], s.[CanApprove]);
GO

PRINT '=== addPermissionRows migration complete ===';
GO
