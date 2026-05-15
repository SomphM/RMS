-- =============================================================
-- RMS Migration: Create RMS_Locations (if not already present)
-- Safe to re-run: DDL guarded with OBJECT_ID check
-- =============================================================

IF OBJECT_ID('dbo.RMS_Locations', 'U') IS NULL
BEGIN
  CREATE TABLE [dbo].[RMS_Locations] (
    [LocationID]  INT           IDENTITY(1,1) NOT NULL,
    [Location]    NVARCHAR(200) NOT NULL,
    [Department]  NVARCHAR(100) NULL,
    [Province]    NVARCHAR(100) NULL,
    [Balance]     INT           NOT NULL DEFAULT 0,
    [Limit]       INT           NULL,
    [SaleCode]    NVARCHAR(50)  NULL,
    [IsActive]    BIT           NOT NULL DEFAULT 1,
    [aUser]       NVARCHAR(50)  NULL,
    [aDate]       DATETIME      NOT NULL DEFAULT GETDATE(),
    [uUser]       NVARCHAR(50)  NULL,
    [uDate]       DATETIME      NOT NULL DEFAULT GETDATE(),
    CONSTRAINT PK_RMS_Locations PRIMARY KEY ([LocationID])
  );
  PRINT 'Created table: RMS_Locations';
END
ELSE
  PRINT 'Skipped: RMS_Locations already exists';
GO

-- -------------------------------------------------------------
-- Apply FK: RMS_Users.LocationID → RMS_Locations
-- (was skipped in addNewTables.sql because table didn't exist)
-- -------------------------------------------------------------
IF OBJECT_ID('dbo.FK_RMS_Users_LocationID', 'F') IS NULL
   AND OBJECT_ID('dbo.RMS_Users', 'U') IS NOT NULL
BEGIN
  ALTER TABLE [dbo].[RMS_Users]
    ADD CONSTRAINT FK_RMS_Users_LocationID
    FOREIGN KEY ([LocationID]) REFERENCES [dbo].[RMS_Locations]([LocationID]);
  PRINT 'Added FK: RMS_Users.LocationID → RMS_Locations';
END
GO

-- Apply FK: RMS_UploadBatch.ToLocationID → RMS_Locations
IF OBJECT_ID('dbo.FK_RMS_UploadBatch_LocationID', 'F') IS NULL
   AND OBJECT_ID('dbo.RMS_UploadBatch', 'U') IS NOT NULL
BEGIN
  ALTER TABLE [dbo].[RMS_UploadBatch]
    ADD CONSTRAINT FK_RMS_UploadBatch_LocationID
    FOREIGN KEY ([ToLocationID]) REFERENCES [dbo].[RMS_Locations]([LocationID]);
  PRINT 'Added FK: RMS_UploadBatch.ToLocationID → RMS_Locations';
END
GO

-- -------------------------------------------------------------
-- Seed sample locations (only if table is empty)
-- -------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM [dbo].[RMS_Locations])
BEGIN
  INSERT INTO [dbo].[RMS_Locations]
    ([Location], [Department], [Province], [Balance], [Limit], [SaleCode], [IsActive])
  VALUES
    ('Head Office - Vientiane',   '1. HQ',       'Vientiane Capital', 500, 600, 'HQ001', 1),
    ('Warehouse Central',         '2. WAREHOUSE', 'Vientiane Capital', 10000, NULL, 'WH001', 1),
    ('Sale Vientiane 01',         '3. SALES',    'Vientiane Capital', 120, 150, 'S001', 1),
    ('Sale Vientiane 02',         '3. SALES',    'Vientiane Capital',  85, 150, 'S002', 1),
    ('Sale Savannakhet 01',       '3. SALES',    'Savannakhet',        60, 100, 'S003', 1),
    ('Sale Luangprabang 01',      '3. SALES',    'Luangprabang',       45, 100, 'S004', 1),
    ('Distributor Pakse',         '6. DIST',     'Champasak',         200, 250, 'D001', 1),
    ('Distributor Vientiane',     '6. DIST',     'Vientiane Capital', 350, 400, 'D002', 1),
    ('RES Team Central',          '4. RES',      'Vientiane Capital',   0, NULL, 'R001', 1),
    ('Inactive Branch',           '3. SALES',    'Vientiane Capital',   0, 50,  'S099', 0);
  PRINT 'Seeded: RMS_Locations (10 sample rows)';
END
ELSE
  PRINT 'Skipped: RMS_Locations already has data';
GO

PRINT '=== addLocations migration complete ===';
GO
