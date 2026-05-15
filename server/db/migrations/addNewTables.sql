-- =============================================================
-- RMS Migration: Add auth & upload tables
-- Targets   : [RMS] database
-- Safe to re-run: all DDL guarded with OBJECT_ID checks
-- FKs to RMS_Locations / RMS_MSISDN added conditionally
--   (safe whether existing tables are present or not yet)
-- =============================================================

-- -------------------------------------------------------------
-- 1. RMS_Users
-- -------------------------------------------------------------
IF OBJECT_ID('dbo.RMS_Users', 'U') IS NULL
BEGIN
  CREATE TABLE [dbo].[RMS_Users] (
    [UserID]       INT           IDENTITY(1,1) NOT NULL,
    [Username]     NVARCHAR(50)  NOT NULL,
    [PasswordHash] NVARCHAR(255) NOT NULL,
    [FullName]     NVARCHAR(100) NULL,
    [LocationID]   INT           NULL,
    [Role]         NVARCHAR(20)  NOT NULL DEFAULT 'user',
    [IsActive]     BIT           NOT NULL DEFAULT 1,
    [aUser]        NVARCHAR(50)  NULL,
    [aDate]        DATETIME      NOT NULL DEFAULT GETDATE(),
    [uUser]        NVARCHAR(50)  NULL,
    [uDate]        DATETIME      NOT NULL DEFAULT GETDATE(),
    CONSTRAINT PK_RMS_Users PRIMARY KEY ([UserID])
  );

  ALTER TABLE [dbo].[RMS_Users]
    ADD CONSTRAINT UQ_RMS_Users_Username UNIQUE ([Username]);

  PRINT 'Created table: RMS_Users';
END
ELSE
  PRINT 'Skipped: RMS_Users already exists';
GO

-- FK: RMS_Users.LocationID → RMS_Locations (only if RMS_Locations exists)
IF OBJECT_ID('dbo.RMS_Locations', 'U') IS NOT NULL
  AND OBJECT_ID('dbo.FK_RMS_Users_LocationID', 'F') IS NULL
BEGIN
  ALTER TABLE [dbo].[RMS_Users]
    ADD CONSTRAINT FK_RMS_Users_LocationID
    FOREIGN KEY ([LocationID]) REFERENCES [dbo].[RMS_Locations]([LocationID]);
  PRINT 'Added FK: RMS_Users.LocationID → RMS_Locations';
END
GO

-- -------------------------------------------------------------
-- 2. RMS_UserPermissions
-- -------------------------------------------------------------
IF OBJECT_ID('dbo.RMS_UserPermissions', 'U') IS NULL
BEGIN
  CREATE TABLE [dbo].[RMS_UserPermissions] (
    [PermID]     INT          IDENTITY(1,1) NOT NULL,
    [Role]       NVARCHAR(20) NOT NULL,
    [Module]     NVARCHAR(50) NOT NULL,
    [CanView]    BIT          NOT NULL DEFAULT 0,
    [CanUpload]  BIT          NOT NULL DEFAULT 0,
    [CanApprove] BIT          NOT NULL DEFAULT 0,
    CONSTRAINT PK_RMS_UserPermissions PRIMARY KEY ([PermID]),
    CONSTRAINT UQ_RMS_Perms_RoleModule UNIQUE ([Role], [Module])
  );
  PRINT 'Created table: RMS_UserPermissions';
END
ELSE
  PRINT 'Skipped: RMS_UserPermissions already exists';
GO

-- -------------------------------------------------------------
-- 3. RMS_UploadBatch
-- -------------------------------------------------------------
IF OBJECT_ID('dbo.RMS_UploadBatch', 'U') IS NULL
BEGIN
  CREATE TABLE [dbo].[RMS_UploadBatch] (
    [BatchID]      INT           IDENTITY(1,1) NOT NULL,
    [SRF_No]       NVARCHAR(30)  NULL,
    [TypeSim]      NVARCHAR(50)  NULL,
    [Requester]    NVARCHAR(100) NULL,
    [TotalQty]     INT           NULL,
    [IssueDate]    DATE          NULL,
    [ToLocationID] INT           NULL,
    [FileName]     NVARCHAR(255) NULL,
    [UploadedBy]   INT           NULL,
    [UploadedAt]   DATETIME      NOT NULL DEFAULT GETDATE(),
    [Status]       NVARCHAR(20)  NOT NULL DEFAULT 'pending',
    CONSTRAINT PK_RMS_UploadBatch PRIMARY KEY ([BatchID])
  );
  PRINT 'Created table: RMS_UploadBatch';
END
ELSE
  PRINT 'Skipped: RMS_UploadBatch already exists';
GO

-- FK: RMS_UploadBatch.ToLocationID → RMS_Locations (conditional)
IF OBJECT_ID('dbo.RMS_Locations', 'U') IS NOT NULL
  AND OBJECT_ID('dbo.FK_RMS_UploadBatch_LocationID', 'F') IS NULL
BEGIN
  ALTER TABLE [dbo].[RMS_UploadBatch]
    ADD CONSTRAINT FK_RMS_UploadBatch_LocationID
    FOREIGN KEY ([ToLocationID]) REFERENCES [dbo].[RMS_Locations]([LocationID]);
  PRINT 'Added FK: RMS_UploadBatch.ToLocationID → RMS_Locations';
END
GO

-- FK: RMS_UploadBatch.UploadedBy → RMS_Users
IF OBJECT_ID('dbo.FK_RMS_UploadBatch_UploadedBy', 'F') IS NULL
BEGIN
  ALTER TABLE [dbo].[RMS_UploadBatch]
    ADD CONSTRAINT FK_RMS_UploadBatch_UploadedBy
    FOREIGN KEY ([UploadedBy]) REFERENCES [dbo].[RMS_Users]([UserID]);
  PRINT 'Added FK: RMS_UploadBatch.UploadedBy → RMS_Users';
END
GO

-- -------------------------------------------------------------
-- 4. Seed: RMS_UserPermissions
-- -------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM [dbo].[RMS_UserPermissions])
BEGIN
  INSERT INTO [dbo].[RMS_UserPermissions] ([Role],[Module],[CanView],[CanUpload],[CanApprove]) VALUES
    ('admin',       'movement',  1, 1, 1),
    ('admin',       'locations', 1, 1, 1),
    ('admin',       'users',     1, 1, 1),
    ('admin',       'reports',   1, 1, 1),
    ('inventory',   'movement',  1, 1, 0),
    ('rse',         'movement',  1, 1, 0),
    ('des',         'movement',  1, 1, 0),
    ('team_leader', 'movement',  1, 0, 1),
    ('sale',        'movement',  1, 0, 0);
  PRINT 'Seeded: RMS_UserPermissions (9 rows)';
END
ELSE
  PRINT 'Skipped: RMS_UserPermissions already has data';
GO

-- -------------------------------------------------------------
-- 5. Seed: admin user  (password: Admin@1234, bcrypt rounds=12)
-- -------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM [dbo].[RMS_Users] WHERE [Username] = 'admin')
BEGIN
  INSERT INTO [dbo].[RMS_Users] ([Username],[PasswordHash],[FullName],[Role],[IsActive],[aUser])
  VALUES (
    'admin',
    '$2a$12$HTACwufQAAVNusbZbEyBSuJgtZy9KhNWIo1FzricLjwEqojNRLxju',
    'Administrator',
    'admin',
    1,
    'migration'
  );
  PRINT 'Seeded: admin user (Username=admin, Password=Admin@1234)';
END
ELSE
  PRINT 'Skipped: admin user already exists';
GO

PRINT '=== Migration complete ===';
GO
