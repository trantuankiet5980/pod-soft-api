export type CatalogNode = {
  code: string;
  label: string;
  kind: "GROUP" | "LEAF";
  isActive?: boolean;
  children?: CatalogNode[];
};

export const REQUEST_VOUCHER_CATALOG_TREE: CatalogNode = {
  code: "SYSTEM",
  label: "System configuration",
  kind: "GROUP",
  children: [
    {
      code: "REQUEST",
      label: "Requests",
      kind: "GROUP",
      children: [],
    },
    {
      code: "LEAVE_REQUEST",
      label: "Leave Requests",
      kind: "GROUP",
      children: [],
    },
    {
      code: "FINANCE",
      label: "Finance",
      kind: "GROUP",
      children: [
        {
          code: "PROPOSAL",
          label: "Proposals",
          kind: "GROUP",
          children: [],
        },
        {
          code: "VOUCHER",
          label: "Vouchers",
          kind: "GROUP",
          children: [],
        },
      ],
    },
  ],
};

export const FINANCE_PREFIXES = [
  "ADVANCE_PROPOSAL",
  "SALARY_ADVANCE_PROPOSAL",
  "REIMBURSEMENT_PROPOSAL",
  "PAYMENT_PROPOSAL",
  "RECEIPT_PROPOSAL",
  "PAYMENT_VOUCHER",
  "RECEIPT_VOUCHER",
];

export function isFinanceLeaf(code: string) {
  return FINANCE_PREFIXES.includes(code);
}

export function isCatalogCodeSafe(code: string) {
  return /^[A-Z0-9_]+$/.test(code);
}

export function isApprovalCatalogCode(code: string) {
  return isCatalogCodeSafe(code);
}

export const REQUEST_CREATOR_ROLES = ["EMPLOYEE", "ACCOUNTANT"];
export const VOUCHER_CREATOR_ROLES = ["ACCOUNTANT"];

export const FINANCE_CATALOG_BY_BASE_KIND = {
  ADVANCE_PROPOSAL: "ADVANCE_REQUEST",
  SALARY_ADVANCE_PROPOSAL: "SALARY_ADVANCE_REQUEST",
  REIMBURSEMENT_PROPOSAL: "REIMBURSEMENT_REQUEST",
  PAYMENT_PROPOSAL: "PAYMENT_REQUEST",
  RECEIPT_PROPOSAL: "RECEIPT_REQUEST",
  PAYMENT_VOUCHER: "PAYMENT_VOUCHER",
  RECEIPT_VOUCHER: "RECEIPT_VOUCHER",
};
