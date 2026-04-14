-- Add workflow metadata for leave approvals
ALTER TABLE "LeaveRequest"
ADD COLUMN "reason" TEXT,
ADD COLUMN "decidedAt" TIMESTAMP(3),
ADD COLUMN "decisionReason" TEXT,
ADD COLUMN "approverEmployeeId" TEXT;

CREATE INDEX "LeaveRequest_tenantId_status_idx" ON "LeaveRequest"("tenantId", "status");
CREATE INDEX "LeaveRequest_tenantId_approverEmployeeId_idx" ON "LeaveRequest"("tenantId", "approverEmployeeId");

ALTER TABLE "LeaveRequest"
ADD CONSTRAINT "LeaveRequest_approverEmployeeId_fkey"
FOREIGN KEY ("approverEmployeeId") REFERENCES "Employee"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

