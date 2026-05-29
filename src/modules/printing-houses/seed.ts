import { NestFactory } from "@nestjs/core";
import { Logger } from "@nestjs/common";
import { AppModule } from "../../app.module";
import { PrintingHousesService } from "./printing-houses.service";

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const service = app.get(PrintingHousesService);
  const logger = new Logger("SeedPrintingHouses");

  const mockData = [
    {
      code: "PH-001",
      companyName: "SwiftPOD",
      taxCode: "TAX-101",
      address: "123 Main St, New York, NY",
      operationalStatus: "active",
      priorityLevel: "high",
      verificationStatus: "verified",
      pricingLevel: "standard",
      paymentTermsNotes: "Net 30",
      contacts: [{ type: "email", value: "contact@swiftpod.com", isPrimary: true }],
      contactPersons: [{ fullName: "Alice Smith", roleTitle: "Account Manager" }],
    },
    {
      code: "PH-002",
      companyName: "Dreamship",
      taxCode: "TAX-102",
      address: "456 Market St, San Francisco, CA",
      operationalStatus: "active",
      priorityLevel: "high",
      verificationStatus: "verified",
      pricingLevel: "premium",
      paymentTermsNotes: "Net 15",
      contacts: [{ type: "email", value: "sales@dreamship.com", isPrimary: true }],
      contactPersons: [{ fullName: "Bob Johnson", roleTitle: "VP Sales" }],
    },
    {
      code: "PH-003",
      companyName: "Merchize",
      taxCode: "TAX-103",
      address: "789 Tech Blvd, Austin, TX",
      operationalStatus: "active",
      priorityLevel: "normal",
      verificationStatus: "pending_audit",
      pricingLevel: "economy",
      paymentTermsNotes: "Net 45",
      contacts: [{ type: "phone", value: "555-0103", isPrimary: true }],
      contactPersons: [{ fullName: "Carol White", roleTitle: "Director" }],
    },
    {
      code: "PH-004",
      companyName: "LENFUL",
      taxCode: "TAX-104",
      address: "321 Industry Way, Chicago, IL",
      operationalStatus: "suspended",
      priorityLevel: "low",
      verificationStatus: "unverified",
      pricingLevel: "standard",
      paymentTermsNotes: "Prepaid only",
      contacts: [{ type: "email", value: "info@lenful.com", isPrimary: true }],
      contactPersons: [{ fullName: "Dave Brown", roleTitle: "Manager" }],
    },
    {
      code: "PH-005",
      companyName: "FalconPrint-Fulfillment",
      taxCode: "TAX-105",
      address: "654 Print Ave, Denver, CO",
      operationalStatus: "active",
      priorityLevel: "normal",
      verificationStatus: "verified",
      pricingLevel: "standard",
      paymentTermsNotes: "Net 30",
      contacts: [{ type: "email", value: "hello@falconprint.com", isPrimary: true }],
      contactPersons: [{ fullName: "Eve Davis", roleTitle: "Coordinator" }],
    },
    {
      code: "PH-006",
      companyName: "FlashPOD",
      taxCode: "TAX-106",
      address: "987 Express Rd, Seattle, WA",
      operationalStatus: "active",
      priorityLevel: "high",
      verificationStatus: "verified",
      pricingLevel: "economy",
      paymentTermsNotes: "Net 15",
      contacts: [{ type: "phone", value: "555-0106", isPrimary: true }],
      contactPersons: [{ fullName: "Frank Green", roleTitle: "Head of Support" }],
    },
    {
      code: "PH-007",
      companyName: "Zootpop",
      taxCode: "TAX-107",
      address: "147 Printway Ln, Miami, FL",
      operationalStatus: "active",
      priorityLevel: "low",
      verificationStatus: "unverified",
      pricingLevel: "premium",
      paymentTermsNotes: "Net 30",
      contacts: [{ type: "email", value: "sales@zootpop.com", isPrimary: true }],
      contactPersons: [{ fullName: "Grace Hall", roleTitle: "Sales Lead" }],
    },
    {
      code: "PH-008",
      companyName: "Printway",
      taxCode: "TAX-108",
      address: "258 Quality Cir, Boston, MA",
      operationalStatus: "inactive",
      priorityLevel: "normal",
      verificationStatus: "pending_audit",
      pricingLevel: "standard",
      paymentTermsNotes: "Net 60",
      contacts: [{ type: "email", value: "support@printway.com", isPrimary: true }],
      contactPersons: [{ fullName: "Henry Ford", roleTitle: "Operations" }],
    },
    {
      code: "PH-009",
      companyName: "CustomCat",
      taxCode: "TAX-109",
      address: "369 Value St, Dallas, TX",
      operationalStatus: "active",
      priorityLevel: "normal",
      verificationStatus: "verified",
      pricingLevel: "economy",
      paymentTermsNotes: "Net 30",
      contacts: [{ type: "phone", value: "555-0109", isPrimary: true }],
      contactPersons: [{ fullName: "Ivy Adams", roleTitle: "Support" }],
    },
    {
      code: "PH-010",
      companyName: "Gooten",
      taxCode: "TAX-110",
      address: "741 Premium Blvd, Atlanta, GA",
      operationalStatus: "active",
      priorityLevel: "high",
      verificationStatus: "verified",
      pricingLevel: "premium",
      paymentTermsNotes: "Net 15",
      contacts: [{ type: "email", value: "hello@gooten.com", isPrimary: true }],
      contactPersons: [{ fullName: "Jack Doe", roleTitle: "Account Executive" }],
    },
  ];

  for (const data of mockData) {
    try {
      await service.create(data, 1);
      logger.log(`Created ${data.code} - ${data.companyName}`);
    } catch (e: any) {
      logger.log(`Failed or already exists: ${data.code} - ${e.message}`);
    }
  }

  await app.close();
}

bootstrap();
