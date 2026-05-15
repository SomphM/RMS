-- =============================================================
-- RMS Migration: RMS_UploadBatch_Items (movement line items)
-- Safe to re-run
-- =============================================================
IF OBJECT_ID('dbo.RMS_UploadBatch_Items', 'U') IS NULL
BEGIN
  CREATE TABLE [dbo].[RMS_UploadBatch_Items] (
    [ItemID]     INT            IDENTITY(1,1) NOT NULL,
    [BatchID]    INT            NOT NULL,
    [MSISDN]     NVARCHAR(20)   NOT NULL,
    [IMSI]       NVARCHAR(20)   NULL,
    [IssuedTo]   NVARCHAR(100)  NULL,
    [LocationID] INT            NULL,
    [Status]     NVARCHAR(20)   NOT NULL DEFAULT 'pending',
    [ErrorMsg]   NVARCHAR(500)  NULL,
    CONSTRAINT PK_RMS_UploadBatch_Items PRIMARY KEY ([ItemID])
  );

  ALTER TABLE [dbo].[RMS_UploadBatch_Items]
    ADD CONSTRAINT FK_BatchItems_BatchID
    FOREIGN KEY ([BatchID]) REFERENCES [dbo].[RMS_UploadBatch]([BatchID]) ON DELETE CASCADE;

  PRINT 'Created table: RMS_UploadBatch_Items';
END
ELSE
  PRINT 'Skipped: RMS_UploadBatch_Items already exists';
GO
