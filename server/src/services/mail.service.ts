/**
 * PlotPin Mail Service
 * Provides mock and transactional email notifications for booking and reservation events.
 */

export interface EmailPayload {
  to: string;
  recipientName: string;
  subject: string;
  bodyHtml: string;
  bodyText: string;
}

export class MailService {
  private static instance: MailService;

  private constructor() {}

  public static getInstance(): MailService {
    if (!MailService.instance) {
      MailService.instance = new MailService();
    }
    return MailService.instance;
  }

  /**
   * Internal sender: logs outgoing notification to server stream and keeps record.
   */
  public async sendMail(payload: EmailPayload): Promise<{ success: boolean; messageId: string }> {
    const messageId = `msg-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

    console.info(`[MAIL-SERVICE] [${messageId}] 📧 Sending email:`);
    console.info(`  To: ${payload.recipientName} <${payload.to}>`);
    console.info(`  Subject: ${payload.subject}`);
    console.info(`  Snippet: ${payload.bodyText.substring(0, 120)}...`);

    return {
      success: true,
      messageId,
    };
  }

  /**
   * Notification when a seeker initiates a new booking (Sent to Owner & Seeker)
   */
  public async notifyBookingCreated(params: {
    bookingCode: string;
    listingTitle: string;
    amount: number;
    bookingType: 'SALE_TOKEN' | 'RENT_RESERVATION';
    seekerName: string;
    seekerEmail: string;
    ownerName: string;
    ownerEmail: string;
    moveInDate?: Date | null;
    leaseMonths?: number | null;
  }): Promise<void> {
    const isSale = params.bookingType === 'SALE_TOKEN';
    const typeLabel = isSale ? 'Purchase Token Reservation' : 'Rental Lease Reservation';

    // 1. Notify Property Owner
    await this.sendMail({
      to: params.ownerEmail,
      recipientName: params.ownerName,
      subject: `[PlotPin] New Booking Request: ${params.bookingCode} for "${params.listingTitle}"`,
      bodyText: `Hello ${params.ownerName},\n\nA new booking request (${typeLabel}) has been placed by ${params.seekerName} for your property "${params.listingTitle}".\nBooking Reference: ${params.bookingCode}\nDeposit/Token Amount: INR ${params.amount.toLocaleString('en-IN')}\n${params.leaseMonths ? `Lease Duration: ${params.leaseMonths} months\n` : ''}${params.moveInDate ? `Requested Move-In Date: ${new Date(params.moveInDate).toDateString()}\n` : ''}\nPlease review and confirm or reject this booking in your PlotPin Owner Dashboard.`,
      bodyHtml: `<p>Hello <strong>${params.ownerName}</strong>,</p><p>A new booking request has been placed by <strong>${params.seekerName}</strong> for your property <strong>${params.listingTitle}</strong>.</p><ul><li>Reference Code: <strong>${params.bookingCode}</strong></li><li>Amount Paid: <strong>INR ${params.amount.toLocaleString('en-IN')}</strong></li></ul>`,
    });

    // 2. Notify Seeker with Confirmation Receipt
    await this.sendMail({
      to: params.seekerEmail,
      recipientName: params.seekerName,
      subject: `[PlotPin] Booking Request Submitted: ${params.bookingCode}`,
      bodyText: `Hello ${params.seekerName},\n\nYour booking request for "${params.listingTitle}" has been successfully submitted to the owner for confirmation.\nBooking Reference: ${params.bookingCode}\nToken Amount: INR ${params.amount.toLocaleString('en-IN')}\nStatus: Pending Owner Confirmation.\n\nYou can track this reservation anytime under My Bookings on PlotPin.`,
      bodyHtml: `<p>Hello <strong>${params.seekerName}</strong>,</p><p>Your booking request for <strong>${params.listingTitle}</strong> has been submitted to the owner.</p><p>Booking Code: <strong>${params.bookingCode}</strong></p>`,
    });
  }

  /**
   * Notification when Owner confirms booking
   */
  public async notifyBookingConfirmed(params: {
    bookingCode: string;
    listingTitle: string;
    seekerName: string;
    seekerEmail: string;
    ownerName: string;
    ownerEmail: string;
  }): Promise<void> {
    await this.sendMail({
      to: params.seekerEmail,
      recipientName: params.seekerName,
      subject: `[PlotPin] Great News! Booking Confirmed: ${params.bookingCode}`,
      bodyText: `Hello ${params.seekerName},\n\nThe owner ${params.ownerName} has confirmed your booking (${params.bookingCode}) for "${params.listingTitle}".\nThe property is now locked for you while final documentation and handover proceed.\nRepresentative Email: ${params.ownerEmail}`,
      bodyHtml: `<p>Hello <strong>${params.seekerName}</strong>,</p><p>Your booking <strong>${params.bookingCode}</strong> for <strong>${params.listingTitle}</strong> has been <strong>CONFIRMED</strong> by the owner.</p>`,
    });
  }

  /**
   * Notification when Owner rejects booking
   */
  public async notifyBookingRejected(params: {
    bookingCode: string;
    listingTitle: string;
    seekerName: string;
    seekerEmail: string;
    ownerName: string;
    reason?: string | null;
  }): Promise<void> {
    await this.sendMail({
      to: params.seekerEmail,
      recipientName: params.seekerName,
      subject: `[PlotPin] Update on Booking: ${params.bookingCode}`,
      bodyText: `Hello ${params.seekerName},\n\nWe regret to inform you that your booking request (${params.bookingCode}) for "${params.listingTitle}" was not accepted by the owner.${params.reason ? `\nReason: ${params.reason}` : ''}\nAny token authorization has been released. You can continue exploring other available properties on PlotPin.`,
      bodyHtml: `<p>Hello <strong>${params.seekerName}</strong>,</p><p>Your booking <strong>${params.bookingCode}</strong> was rejected by the owner.</p>${params.reason ? `<p>Reason: ${params.reason}</p>` : ''}`,
    });
  }

  /**
   * Notification when Seeker or Admin cancels booking
   */
  public async notifyBookingCancelled(params: {
    bookingCode: string;
    listingTitle: string;
    seekerName: string;
    seekerEmail: string;
    ownerName: string;
    ownerEmail: string;
    cancelledBy: string;
    reason?: string | null;
  }): Promise<void> {
    const text = `The reservation (${params.bookingCode}) for property "${params.listingTitle}" has been cancelled by ${params.cancelledBy}.${params.reason ? `\nReason: ${params.reason}` : ''}\nThe property is now released back to AVAILABLE status.`;

    await Promise.all([
      this.sendMail({
        to: params.seekerEmail,
        recipientName: params.seekerName,
        subject: `[PlotPin] Booking Cancellation: ${params.bookingCode}`,
        bodyText: `Hello ${params.seekerName},\n\n${text}`,
        bodyHtml: `<p>${text}</p>`,
      }),
      this.sendMail({
        to: params.ownerEmail,
        recipientName: params.ownerName,
        subject: `[PlotPin] Booking Cancellation: ${params.bookingCode}`,
        bodyText: `Hello ${params.ownerName},\n\n${text}`,
        bodyHtml: `<p>${text}</p>`,
      }),
    ]);
  }

  /**
   * Notification when Owner completes booking (Property Sold or Leased)
   */
  public async notifyBookingCompleted(params: {
    bookingCode: string;
    listingTitle: string;
    seekerName: string;
    seekerEmail: string;
    ownerName: string;
    ownerEmail: string;
  }): Promise<void> {
    const text = `Booking ${params.bookingCode} for "${params.listingTitle}" has been marked as fully COMPLETED. The property is officially recorded as Sold/Rented. Congratulations!`;

    await Promise.all([
      this.sendMail({
        to: params.seekerEmail,
        recipientName: params.seekerName,
        subject: `[PlotPin] Booking Completed: ${params.bookingCode}`,
        bodyText: `Hello ${params.seekerName},\n\n${text}`,
        bodyHtml: `<p>${text}</p>`,
      }),
      this.sendMail({
        to: params.ownerEmail,
        recipientName: params.ownerName,
        subject: `[PlotPin] Property Handover Completed: ${params.bookingCode}`,
        bodyText: `Hello ${params.ownerName},\n\n${text}`,
        bodyHtml: `<p>${text}</p>`,
      }),
    ]);
  }
}

export const mailService = MailService.getInstance();
