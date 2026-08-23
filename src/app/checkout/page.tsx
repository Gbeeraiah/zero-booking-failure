'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useBooking } from '@/context/booking-context';
import { hotelId, rooms } from '@/lib/data/hotel';
import type { RecommendationSlot } from '@/lib/data/types';
import { Button } from '@/components/ui/Button';
import { HotelSummaryCard } from '@/components/checkout/HotelSummaryCard';
import { GuestForm } from '@/components/checkout/GuestForm';
import { PaymentMethodSelector } from '@/components/checkout/PaymentMethodSelector';
import { ContactForm } from '@/components/checkout/ContactForm';
import { ImportantInfoList } from '@/components/checkout/ImportantInfoList';
import { PriceSummaryCard } from '@/components/checkout/PriceSummaryCard';
import { ProcessingOverlay } from '@/components/checkout/ProcessingOverlay';
import { ComparisonModal } from '@/components/checkout/ComparisonModal';
import { ConfirmationCard } from '@/components/checkout/ConfirmationCard';

function generateConfirmationNumber(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export default function CheckoutPage() {
  const router = useRouter();
  const {
    selectedRoomId,
    selectedRate,
    recommendations,
    activeAlternative,
    hydrated,
    attemptCheckout,
    chooseAlternative,
    rejectAlternative,
  } = useBooking();

  const [isBooking, setIsBooking] = useState(false);
  const [failureMessage, setFailureMessage] = useState<string | null>(null);
  const [bookingSucceeded, setBookingSucceeded] = useState(false);
  const [confirmationNumber, setConfirmationNumber] = useState('');

  useEffect(() => {
    if (hydrated && (!selectedRoomId || !selectedRate)) {
      router.replace(`/hotel/${hotelId}`);
    }
  }, [hydrated, selectedRoomId, selectedRate, router]);

  if (!hydrated || !selectedRoomId || !selectedRate) {
    return null;
  }

  const currentRoom = activeAlternative ? activeAlternative.room : rooms.find((r) => r.roomId === selectedRoomId)!;
  const currentRate = activeAlternative ? activeAlternative.rate : selectedRate;

  async function handleBookAndPay() {
    setIsBooking(true);
    const result = await attemptCheckout();
    setIsBooking(false);

    if (result.success) {
      setBookingSucceeded(true);
      setConfirmationNumber(generateConfirmationNumber());
      setFailureMessage(null);
    } else {
      setFailureMessage(result.message);
    }
  }

  function handleChooseAlternative(slot: RecommendationSlot) {
    chooseAlternative(slot);
    setFailureMessage(null);
  }

  function handleCancelModal() {
    rejectAlternative();
    setFailureMessage(null);
  }

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <h1 className="text-2xl font-bold text-pcln-gray-900">
        {bookingSucceeded ? 'Booking Confirmation' : 'Checkout'}
      </h1>

      {bookingSucceeded ? (
        <div className="mt-4">
          <ConfirmationCard room={currentRoom} rate={currentRate} confirmationNumber={confirmationNumber} />
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="space-y-4 md:col-span-2">
            <HotelSummaryCard room={currentRoom} rate={currentRate} />
            <GuestForm />
            <PaymentMethodSelector />
            <ContactForm />
            <ImportantInfoList rate={currentRate} />
            <Button className="w-full" onClick={handleBookAndPay} disabled={isBooking}>
              Book &amp; Pay
            </Button>
          </div>
          <div>
            <PriceSummaryCard rate={currentRate} />
          </div>
        </div>
      )}

      {isBooking && <ProcessingOverlay />}

      <ComparisonModal
        open={failureMessage !== null}
        failureMessage={failureMessage ?? ''}
        originalRoom={currentRoom}
        originalRate={currentRate}
        recommendations={recommendations}
        onChoose={handleChooseAlternative}
        onCancel={handleCancelModal}
      />
    </main>
  );
}
