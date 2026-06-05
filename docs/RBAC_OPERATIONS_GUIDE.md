# RBAC Operations Guide

Tài liệu này mô tả cách vận hành account, role, group, permission, navigation và cách thêm module/chức năng mới để hệ thống vẫn bảo mật, dễ bảo trì và không lệch giữa frontend/backend.

## 1. Khái Niệm Chính

| Khái niệm | Ý nghĩa |
| --- | --- |
| User / Account | Tài khoản nhân viên đăng nhập hệ thống. Quản lý tại `Settings > Employees`. |
| Role | Nhóm quyền nghiệp vụ, ví dụ `Admin`, `Manager`, `Order Staff`, `Accountant`. |
| Group | Nhóm người dùng, ví dụ `Order Team`, `Accounting Team`. Group có thể được gán role. |
| Permission | Quyền cụ thể theo `site/module/feature/action`. Ví dụ: `admin/orders/default/view`. |
| Module | Cụm chức năng lớn, ví dụ `orders`, `cashflow`, `settings`, `authorization`. |
| Feature | Màn hình hoặc phần con trong module, ví dụ `roles`, `groups`, `navigation`, `dashboard-layout`. |
| Action | Hành động được phép làm: `view`, `create`, `edit`, `delete`, thêm custom như `export`, `approve`. |
| Navigation | Menu/sidebar. Có menu không đồng nghĩa có quyền API. Backend guard mới là bảo mật thật. |
| SuperAdmin | Tài khoản đặc biệt có thể bypass permission check, dùng cho setup và xử lý sự cố. |

## 2. Các Màn Hình Vận Hành

Vào `Settings` tại:

```text
/manager/settings
```

Các màn quan trọng:

| Màn hình | Dùng để làm gì |
| --- | --- |
| `Employees` | Tạo tài khoản, cập nhật thông tin, khóa/mở user. |
| `Departments` | Quản lý phòng ban, phục vụ tổ chức nhân sự. |
| `Roles` | Tạo/sửa role cơ bản. |
| `RBAC Studio` | Xem metadata module/feature/action, cấu hình permission matrix, preview quyền, validate navigation, export/import RBAC JSON, xem audit log RBAC. |
| `Groups` | Tạo/sửa group và gán role cho group. |
| `Assignments` | Gán role trực tiếp cho user hoặc group. |
| `Navigation Menu` | Quản lý sidebar/menu, route, icon, thứ tự, sub menu. |
| `System Logs` | Xem log vận hành và audit. |

## 3. Flow Tạo Account Và Cấp Quyền

### 3.1. Tạo account mới

1. Đăng nhập bằng tài khoản `Admin` hoặc `SuperAdmin`.
2. Vào `Settings > Employees`.
3. Tạo user mới với các thông tin tối thiểu:
   - username
   - password hoặc cơ chế cấp mật khẩu hiện tại
   - full name
   - email nếu có
   - department nếu có
   - trạng thái active
4. Lưu account.
5. Không nên cấp quyền bằng cách sửa DB tay.

### 3.2. Tạo role mới

Ví dụ cần role `Order Staff`.

1. Vào `Settings > Roles`.
2. Tạo role:
   - name: `Order Staff`
   - type: chọn đúng nhóm vận hành nếu có, thường là `admin` cho manager portal hoặc `staff` cho staff portal.
   - description: ghi rõ role này dùng cho ai.
3. Sau khi tạo role, vào `Settings > RBAC Studio`.
4. Chọn role trong `Roles & Permissions Matrix`.
5. Tick quyền theo module/feature/action:
   - cần thấy màn: tick `view`
   - cần tạo mới: tick `create`
   - cần sửa: tick `edit`
   - cần xóa: tick `delete`
6. Khi save matrix, nhập `reason` rõ ràng, ví dụ:

```text
Grant Order Staff access to view and edit orders for daily fulfillment.
```

Lý do bắt buộc vì thay đổi RBAC sẽ ghi vào `rbac_audit_logs`, sau này còn trace được ai đổi quyền gì và vì sao.

### 3.3. Tạo group và gán role cho group

Nên dùng group khi có nhiều người cùng quyền.

1. Vào `Settings > Groups`.
2. Tạo group, ví dụ `Order Team`.
3. Gán role `Order Staff` cho group.
4. Đưa user vào group nếu UI hiện tại hỗ trợ tại màn group/user. Nếu chưa có flow group membership đầy đủ trên UI, dùng `Assignments` để gán role trực tiếp cho user trước.

### 3.4. Gán role cho user hoặc group

1. Vào `Settings > Assignments`.
2. Chọn role.
3. Chọn assign cho:
   - User: quyền chỉ áp dụng cho user đó.
   - Group: mọi user trong group sẽ hưởng quyền.
4. Lưu.
5. Vào `RBAC Studio > Users & Groups Preview` để kiểm tra quyền cuối cùng của user/group.

### 3.5. Khi nào quyền mới có hiệu lực?

Quyền mới có hiệu lực khi backend resolve lại quyền của user. Với frontend:

1. User logout/login lại là chắc chắn nhất.
2. Hoặc frontend gọi/refetch `/auth/me` để cập nhật permission trong store.
3. Nếu user đang giữ session cũ và cần khóa gấp, admin có thể revoke session qua API/session management hiện có.

## 4. Hệ Thống Bảo Mật Hoạt Động Như Thế Nào

Luồng request chuẩn:

```text
User login
  -> Backend tạo session/cookie
  -> Frontend gọi /auth/me lấy user + roles + permissions
  -> Sidebar/page/action button ẩn hiện theo permissions để cải thiện UX
  -> User gọi API
  -> Backend kiểm tra session
  -> RolesGuard kiểm tra nhóm lớn: Admin/Manager/Employee
  -> PermissionsGuard kiểm tra quyền chi tiết module/feature/action
  -> PermissionResolverService resolve quyền từ role trực tiếp + role qua group
  -> Cho phép hoặc trả 403
```

Điểm quan trọng:

- Frontend chỉ là UX. Ẩn nút không đủ bảo mật.
- Backend guard mới là lớp bảo mật thật.
- Endpoint nhạy cảm phải có permission decorator.
- User không có quyền dù tự curl API vẫn phải bị `403`.
- SuperAdmin bypass permission để setup và cứu sự cố, nhưng không nên dùng làm tài khoản vận hành hằng ngày.
- Request thay đổi dữ liệu dùng session/cookie phải có CSRF token.
- Thay đổi RBAC quan trọng phải có audit log và reason.

## 5. Cấu Trúc Permission Hiện Tại

Dynamic RBAC dùng các bảng chính:

| Bảng | Vai trò |
| --- | --- |
| `rbac_actions` | Danh sách action: `view`, `create`, `edit`, `delete`, `export`, `approve`, `publish`. |
| `rbac_modules` | Danh sách module theo site. |
| `rbac_features` | Feature/màn hình con của module. |
| `rbac_feature_actions` | Feature nào được phép dùng action nào. |
| `rbac_role_permissions` | Quyền thực tế của role, lưu dạng bitmask action. |
| `roles` | Role nghiệp vụ. |
| `user_roles` | Role gán trực tiếp cho user. |
| `groups` | Group người dùng. |
| `group_roles` | Role gán cho group. |
| `user_groups` | User thuộc group. |
| `nav_items` | Cấu hình sidebar/menu. |
| `rbac_audit_logs` | Log thay đổi RBAC, bắt buộc có reason. |
| `system_configs` | Config vận hành, hiện RBAC resolver mode là `dynamic`. |

Action bitmask:

| Action | Bit |
| --- | --- |
| `view` | `1` |
| `create` | `2` |
| `edit` | `4` |
| `delete` | `8` |
| `export` | `16` |
| `approve` | `32` |
| `publish` | `64` |

Ví dụ role có `view + edit` thì `actionBit = 1 + 4 = 5`.

## 6. Khi Thêm Module Hoặc Màn Hình Mới Cần Làm Gì

### 6.1. Quyết định metadata trước khi code

Trước khi code, chốt các key sau:

```text
site: admin hoặc staff
moduleKey: ví dụ email
featureKey: ví dụ templates
actions: view, create, edit, delete, export, approve...
route frontend: /manager/email/templates
API backend: /email/templates
nav label: Email Templates
```

Quy tắc đặt key:

- Dùng chữ thường, kebab-case nếu nhiều từ.
- Không đổi key tùy tiện sau khi production đã dùng.
- `moduleKey` và `featureKey` trong backend, frontend nav và RBAC metadata phải trùng nhau.
- Nếu chỉ thêm màn con trong module cũ thì thêm feature mới, không tạo module mới vô lý.

### 6.2. Backend checklist

Với endpoint mới, bắt buộc kiểm tra:

1. Controller có `@ApiTags(...)` và `@ApiBearerAuth()` nếu endpoint cần auth.
2. Endpoint đọc dữ liệu có permission `view`.
3. Endpoint tạo dữ liệu có permission `create`.
4. Endpoint sửa dữ liệu có permission `edit`.
5. Endpoint xóa dữ liệu có permission `delete`.
6. Không chỉ dùng `@Roles(...)`; phải có permission decorator.
7. API ghi dữ liệu quan trọng nên có audit log.
8. Có DTO validation.
9. Có test cho guard/service/controller hoặc ít nhất test logic permission quan trọng.

Với dynamic RBAC mới, ưu tiên dùng:

```ts
@Roles('Admin', 'Manager')
@RequireRbacPermission({
  site: SystemSite.ADMIN,
  moduleKey: 'email',
  featureKey: 'templates',
  actionKey: 'view',
})
@Get()
findAll() {}
```

Nếu endpoint đang thuộc legacy/static catalog hiện có, có thể dùng:

```ts
@Roles('Admin', 'Manager')
@RequireAdminPermission(AdminModule.ORDER_MANAGEMENT, SystemAction.VIEW)
@Get()
findAll() {}
```

Nhưng khi làm module mới hoàn toàn, nên dùng `@RequireRbacPermission(...)` để bám theo dynamic module/feature/action key.

### 6.3. RBAC metadata checklist

Module/feature mới phải xuất hiện trong RBAC metadata trước khi role có thể tick quyền.

Cách làm khuyến nghị:

1. Dev/staging: có thể import JSON bằng `RBAC Studio > Export/Import`.
2. Production: nên đưa metadata bằng migration hoặc import JSON đã review, không sửa DB tay.
3. Feature mới phải có BASE actions:
   - `view`
   - `create`
   - `edit`
   - `delete`
4. Nếu cần custom action thì thêm vào feature action:
   - `export`
   - `approve`
   - `publish`
5. Sau khi import/seed metadata, vào `RBAC Studio` kiểm tra module/feature/action đã hiện đúng.
6. Vào `Roles & Permissions Matrix` tick quyền cho role cần dùng.
7. Nhập reason khi save.
8. Dùng preview để xác nhận user/group nhận quyền đúng.

### 6.4. Frontend checklist

Khi thêm page mới:

1. Tạo route đúng:

```text
src/app/(dashboard)/manager/<module>/<feature>/page.tsx
```

hoặc staff:

```text
src/app/(dashboard)/staff/<module>/<feature>/page.tsx
```

2. Tạo service gọi API trong `src/features/<feature>/services/...`.
3. Tạo component theo pattern feature hiện có.
4. Thêm nav item trong `Navigation Menu` hoặc seed nav migration nếu cần.
5. Nav item cần đúng:

```text
key/module: email
feature: templates
href: /manager/email/templates
view: manager
```

6. Nếu page thuộc `Settings`, thêm card/group trong settings hub nếu cần.
7. Ẩn/disable button theo action permission để UX tốt hơn, nhưng không được coi đây là bảo mật.
8. Sau khi admin đổi quyền, đảm bảo frontend refetch `/auth/me` hoặc user login lại.

### 6.5. Navigation checklist

Navigation và permission là hai hệ thống khác nhau:

- Có nav item nhưng không có permission: user vẫn không vào được API.
- Có permission nhưng không có nav item: user có thể có quyền API nhưng không thấy menu.

Sau khi thêm nav:

1. Vào `Settings > Navigation Menu` kiểm tra menu.
2. Vào `RBAC Studio > Navigation Validation`.
3. Không để warning kiểu nav trỏ tới module/feature không tồn tại.
4. Test bằng user thường, không dùng SuperAdmin.

## 7. Cách Test Quyền Chuẩn

Khi thêm hoặc sửa chức năng, test tối thiểu 5 case:

1. SuperAdmin truy cập được.
2. User không có role liên quan:
   - không thấy menu/nút trên UI
   - gọi API trực tiếp phải bị `403`
3. User có `view`:
   - thấy màn/list/detail
   - không tạo/sửa/xóa được
4. User có `create/edit/delete`:
   - action tương ứng chạy được
   - action không được cấp vẫn bị chặn
5. User nhận quyền qua group:
   - preview đúng
   - login/refetch `/auth/me` xong UI/API đúng

Nếu sửa role/permission ở production:

1. Ghi reason rõ ràng.
2. Preview user/group trước khi báo hoàn tất.
3. Nếu thu hồi quyền khẩn cấp, revoke session user đó.
4. Kiểm tra audit log sau khi lưu.

## 8. Những Lỗi Hay Gặp

| Lỗi | Nguyên nhân thường gặp | Cách xử lý |
| --- | --- | --- |
| User không thấy menu | Nav chưa gắn đúng module/feature hoặc user thiếu `view`. | Kiểm tra Navigation Validation và User Preview. |
| User thấy menu nhưng API 403 | Frontend nav đúng nhưng role thiếu action backend cần. | Tick quyền trong role matrix. |
| User không thấy quyền mới | Frontend chưa refetch `/auth/me` hoặc session cũ. | Logout/login lại hoặc refetch/revoke session. |
| SuperAdmin test thấy OK nhưng user thường fail | SuperAdmin bypass permission. | Luôn test bằng user thường. |
| Endpoint mới curl được dù UI ẩn | Thiếu permission decorator ở backend. | Thêm `@RequireRbacPermission` hoặc `@RequireAdminPermission`. |
| RBAC Studio không thấy module mới | Metadata chưa seed/import/migrate. | Import JSON hoặc chạy migration RBAC metadata. |
| Danger báo thiếu decorator/test | Controller/source mới chưa đủ convention. | Thêm permission decorator, Swagger decorators, spec test. |

## 9. Checklist MR Cho Module/Chức Năng Mới

Trước khi merge, tick hết:

```text
[ ] Backend endpoint có @Roles phù hợp.
[ ] Backend endpoint có @RequireRbacPermission hoặc @RequireAdminPermission.
[ ] Không có endpoint write nhạy cảm bị bỏ permission.
[ ] DTO có validation.
[ ] Có audit log cho CREATE/UPDATE/DELETE quan trọng.
[ ] RBAC metadata có module/feature/action tương ứng.
[ ] Role matrix test được quyền view/create/edit/delete.
[ ] Navigation item có module/feature/href đúng.
[ ] Navigation Validation không warning nghiêm trọng.
[ ] Frontend page/action button dùng permission để ẩn/disable UX.
[ ] User Preview/Group Preview đúng.
[ ] Test user thường bị 403 khi thiếu quyền.
[ ] Test user thường chạy được khi có quyền.
[ ] Build/lint/test pass.
```

## 10. Prompt Cho AI Agent Khi Code Hoặc Review Chức Năng

Copy prompt này cho AI Agent trước khi yêu cầu code module mới hoặc sửa module cũ:

```text
Bạn là AI Agent đang làm trong dự án POD CRM. Hãy kiểm tra/chỉnh sửa chức năng này theo chuẩn bảo mật RBAC hiện tại.

Yêu cầu bắt buộc:
1. Xác định rõ chức năng thuộc site nào: admin/manager hay staff.
2. Xác định moduleKey, featureKey, actionKey cho từng màn hình và từng API.
3. Với backend, mọi endpoint cần auth phải có @Roles phù hợp và permission decorator:
   - Module dynamic mới dùng @RequireRbacPermission({ site, moduleKey, featureKey, actionKey })
   - Module legacy đã có catalog có thể dùng @RequireAdminPermission hoặc @RequireStaffPermission
4. Không được chỉ ẩn nút ở frontend rồi coi là bảo mật. API phải tự chặn 403 nếu thiếu quyền.
5. Endpoint CREATE/UPDATE/DELETE hoặc thay đổi cấu hình nhạy cảm phải có audit log/reason nếu thuộc RBAC hoặc dữ liệu quan trọng.
6. Nếu thêm module/feature mới, phải cập nhật RBAC metadata: modules, features, feature_actions; BASE actions gồm view/create/edit/delete; custom action nếu cần export/approve/publish.
7. Nếu thêm màn hình mới, phải kiểm tra Navigation Menu: href, view, key/module, feature; chạy/đảm bảo Navigation Validation không orphan.
8. Frontend phải dùng permission từ /auth/me để ẩn/disable menu, page action, button theo view/create/edit/delete.
9. Sau khi đổi role/quyền, đảm bảo luồng refetch /auth/me hoặc login lại được mô tả/test.
10. Thêm hoặc cập nhật test cho permission guard, service/controller, và case user thiếu quyền bị 403.
11. Chạy build/lint/test liên quan và báo rõ kết quả.

Hãy trả về:
- Danh sách file đã kiểm tra/sửa.
- Permission matrix đề xuất cho chức năng này.
- Endpoint nào đã được bảo vệ bằng decorator nào.
- Navigation nào cần thêm/sửa.
- Test case đã chạy hoặc cần bổ sung.
- Rủi ro còn lại nếu có.
```

## 11. Nguyên Tắc Chốt

1. Backend guard là bảo mật thật.
2. Frontend permission chỉ là UX.
3. Không sửa DB production bằng tay để cấp quyền.
4. Role nên đại diện cho nghiệp vụ, không đặt role quá cá nhân.
5. Group dùng để cấp quyền cho đội/nhóm, giảm thao tác lặp.
6. Module/feature/action key phải ổn định.
7. Mọi thay đổi RBAC nhạy cảm phải có reason và audit log.
8. Test bằng user thường, không chỉ test bằng SuperAdmin.
