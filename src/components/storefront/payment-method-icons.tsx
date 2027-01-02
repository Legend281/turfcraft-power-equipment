/**
 * Clean, self-contained SVG payment method icon badges for the storefront footer.
 * Zero external image dependencies, crisp on retina displays, accessible labels.
 */
export function PaymentMethodIcons() {
  return (
    <div
      aria-label="Accepted payment methods"
      className="flex flex-wrap items-center justify-center sm:justify-end gap-1.5"
    >
      {/* Visa */}
      <span
        title="Visa"
        className="inline-flex h-7 w-11 items-center justify-center rounded-[4px] bg-white border border-white/15 shadow-xs"
      >
        <svg viewBox="0 0 48 30" className="h-full w-full" aria-label="Visa">
          <text
            x="24"
            y="19.5"
            textAnchor="middle"
            fill="#1434CB"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="800"
            fontStyle="italic"
            fontSize="12.5"
            letterSpacing="-0.4"
          >
            VISA
          </text>
        </svg>
      </span>

      {/* Mastercard */}
      <span
        title="Mastercard"
        className="inline-flex h-7 w-11 items-center justify-center rounded-[4px] bg-white border border-white/15 shadow-xs"
      >
        <svg
          viewBox="0 0 48 30"
          className="h-full w-full"
          aria-label="Mastercard"
        >
          <circle cx="19" cy="15" r="7.5" fill="#EB001B" />
          <circle cx="29" cy="15" r="7.5" fill="#F79E1B" />
          <path
            d="M24 9.1a7.48 7.48 0 0 0 0 11.8 7.48 7.48 0 0 0 0-11.8Z"
            fill="#FF5F00"
          />
        </svg>
      </span>

      {/* American Express */}
      <span
        title="American Express"
        className="inline-flex h-7 w-11 items-center justify-center rounded-[4px] bg-[#2E77BC] border border-white/15 shadow-xs"
      >
        <svg
          viewBox="0 0 48 30"
          className="h-full w-full"
          aria-label="American Express"
        >
          <text
            x="24"
            y="18.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="800"
            fontSize="9.5"
            letterSpacing="0.3"
          >
            AMEX
          </text>
        </svg>
      </span>

      {/* Discover */}
      <span
        title="Discover"
        className="inline-flex h-7 w-11 items-center justify-center rounded-[4px] bg-white border border-white/15 shadow-xs overflow-hidden"
      >
        <svg
          viewBox="0 0 48 30"
          className="h-full w-full"
          aria-label="Discover"
        >
          <path d="M26 30 L48 16 L48 30 Z" fill="#F47216" />
          <text
            x="24"
            y="17.5"
            textAnchor="middle"
            fill="#171C19"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="800"
            fontSize="7.4"
            letterSpacing="0.2"
          >
            DISCOVER
          </text>
        </svg>
      </span>

      {/* PayPal */}
      <span
        title="PayPal"
        className="inline-flex h-7 w-11 items-center justify-center rounded-[4px] bg-white border border-white/15 shadow-xs"
      >
        <svg viewBox="0 0 48 30" className="h-full w-full" aria-label="PayPal">
          <text
            x="24"
            y="18.5"
            textAnchor="middle"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="800"
            fontStyle="italic"
            fontSize="10.2"
            letterSpacing="-0.3"
          >
            <tspan fill="#003087">Pay</tspan>
            <tspan fill="#0079C1">Pal</tspan>
          </text>
        </svg>
      </span>

      {/* Zelle */}
      <span
        title="Zelle"
        className="inline-flex h-7 w-11 items-center justify-center rounded-[4px] bg-[#6D1ED4] border border-white/15 shadow-xs"
      >
        <svg viewBox="0 0 48 30" className="h-full w-full" aria-label="Zelle">
          <text
            x="24"
            y="19"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="800"
            fontSize="11"
            letterSpacing="-0.2"
          >
            Zelle
          </text>
        </svg>
      </span>

      {/* Cash App */}
      <span
        title="Cash App"
        className="inline-flex h-7 w-11 items-center justify-center rounded-[4px] bg-[#00D632] border border-white/15 shadow-xs"
      >
        <svg
          viewBox="0 0 48 30"
          className="h-full w-full"
          aria-label="Cash App"
        >
          <text
            x="24"
            y="20"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="800"
            fontSize="15"
          >
            $
          </text>
        </svg>
      </span>

      {/* Venmo */}
      <span
        title="Venmo"
        className="inline-flex h-7 w-11 items-center justify-center rounded-[4px] bg-[#008CFF] border border-white/15 shadow-xs"
      >
        <svg viewBox="0 0 48 30" className="h-full w-full" aria-label="Venmo">
          <text
            x="24"
            y="18.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="800"
            fontStyle="italic"
            fontSize="9.8"
            letterSpacing="-0.2"
          >
            venmo
          </text>
        </svg>
      </span>

      {/* Apple Pay */}
      <span
        title="Apple Pay"
        className="inline-flex h-7 w-11 items-center justify-center rounded-[4px] bg-white border border-white/15 shadow-xs"
      >
        <svg
          viewBox="0 0 48 30"
          className="h-full w-full"
          aria-label="Apple Pay"
        >
          <path
            d="M15.6 12.1c.6-.7 1-1.6.9-2.6-.9 0-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.5 1 .1 1.9-.5 2.5-1.2Zm.9 1.4c-1.4-.1-2.6.8-3.2.8-.7 0-1.7-.7-2.8-.7-1.4 0-2.7.8-3.5 2.1-1.5 2.6-.4 6.4 1.1 8.5.7 1 1.6 2.2 2.7 2.1 1.1 0 1.5-.7 2.8-.7 1.3 0 1.7.7 2.8.7 1.2 0 1.9-1 2.6-2 .8-1.2 1.2-2.4 1.2-2.5 0 0-2.3-.9-2.3-3.5 0-2.2 1.8-3.2 1.9-3.3-1-1.5-2.6-1.5-3.3-1.5Z"
            fill="#111111"
            transform="translate(1.5, -1) scale(0.75)"
          />
          <text
            x="30.5"
            y="18.8"
            textAnchor="middle"
            fill="#111111"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="700"
            fontSize="10.2"
            letterSpacing="-0.2"
          >
            Pay
          </text>
        </svg>
      </span>

      {/* Google Pay */}
      <span
        title="Google Pay"
        className="inline-flex h-7 w-11 items-center justify-center rounded-[4px] bg-white border border-white/15 shadow-xs"
      >
        <svg
          viewBox="0 0 48 30"
          className="h-full w-full"
          aria-label="Google Pay"
        >
          <text
            x="13.5"
            y="19"
            textAnchor="middle"
            fill="#4285F4"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="800"
            fontSize="11.5"
          >
            G
          </text>
          <text
            x="30.5"
            y="18.8"
            textAnchor="middle"
            fill="#3C4043"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="700"
            fontSize="10"
            letterSpacing="-0.2"
          >
            Pay
          </text>
        </svg>
      </span>
    </div>
  );
}
