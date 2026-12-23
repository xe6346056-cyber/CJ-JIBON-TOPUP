export type SupplierDeliveryRequest = {
  orderId: string;
  playerUid: string;
  diamonds: number;
};

export type SupplierDeliveryResult = {
  supplierReference: string;
  status: "accepted" | "rejected";
};

export interface DiamondSupplierAdapter {
  submitDelivery(request: SupplierDeliveryRequest): Promise<SupplierDeliveryResult>;
}
