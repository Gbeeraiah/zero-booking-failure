import { redirect } from 'next/navigation';
import { hotelId } from '@/lib/data/hotel';

export default function RootPage() {
  redirect(`/hotel/${hotelId}`);
}
