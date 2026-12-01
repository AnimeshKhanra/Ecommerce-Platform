import Image from "next/image";

import type { OrderItem as Item } from "@/types/order.types";

interface Props {
  item: Item;
}

export default function OrderItem({ item }: Props) {
  return (
    <div className="flex gap-4 border-b pb-4">
      <Image
        src={item.productImage || "/placeholder.png"}
        alt={item.productName}
        width={80}
        height={80}
        className="w-20 h-20 object-cover rounded"
      />

      <div>
        <h4 className="font-semibold">
          {item.productName}
        </h4>

        <p>Qty: {item.quantity}</p>

        <p>₹{item.price}</p>
      </div>
    </div>
  );
}
