import { permanentRedirect } from 'next/navigation';

/** WhatGas and the risk engine now live in the Refrigerant Database. */
export default function WhatGasPage(): never {
  permanentRedirect('/refrigerants');
}
