import { getStoreSettings } from '@/app/actions/settings';
import { getSalesData } from '@/app/actions/sales';
import SalesClient from '../../src/components/SalesClient';

export default async function SalesPage() {
  const [{ sales }, settings] = await Promise.all([getSalesData(), getStoreSettings()]);

  return <SalesClient sales={sales} settings={settings} />;
}