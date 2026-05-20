import {
  SyncRequest,
  SyncRequestStatus,
  SyncRequestType,
} from "./sync-request.entity";

describe("SyncRequest", () => {
  it("can store pending Teeinblue requests", () => {
    const entity = new SyncRequest();
    entity.type = SyncRequestType.TEEINBLUE_ORDER;
    entity.status = SyncRequestStatus.PENDING;
    entity.isDeleted = false;

    expect(entity.type).toBe(SyncRequestType.TEEINBLUE_ORDER);
    expect(entity.status).toBe(SyncRequestStatus.PENDING);
    expect(entity.isDeleted).toBe(false);
  });
});
