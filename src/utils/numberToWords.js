/**
 * Converts a numerical amount in INR to words according to the Indian numbering system.
 * (Crores, Lakhs, Thousands, Hundreds)
 */

const ones = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen'
];

const tens = [
  '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'
];

function convertBelowThousand(n) {
  let word = '';
  if (n >= 100) {
    word += ones[Math.floor(n / 100)] + ' Hundred ';
    n %= 100;
  }
  if (n >= 20) {
    word += tens[Math.floor(n / 10)] + ' ';
    n %= 10;
  }
  if (n > 0) {
    word += ones[n] + ' ';
  }
  return word;
}

export function numberToWords(num) {
  if (num === 0) return 'Zero Rupees Only';
  if (!num || isNaN(num)) return '';

  const parts = Number(num).toFixed(2).split('.');
  let integerPart = parseInt(parts[0], 10);
  const decimalPart = parseInt(parts[1], 10);

  let result = '';

  // Crores (>= 1,00,00,000)
  if (integerPart >= 10000000) {
    const crores = Math.floor(integerPart / 10000000);
    result += convertBelowThousand(crores) + 'Crore ';
    integerPart %= 10000000;
  }

  // Lakhs (>= 1,00,000)
  if (integerPart >= 100000) {
    const lakhs = Math.floor(integerPart / 100000);
    result += convertBelowThousand(lakhs) + 'Lakh ';
    integerPart %= 100000;
  }

  // Thousands (>= 1,000)
  if (integerPart >= 1000) {
    const thousands = Math.floor(integerPart / 1000);
    result += convertBelowThousand(thousands) + 'Thousand ';
    integerPart %= 1000;
  }

  // Remaining below 1,000
  if (integerPart > 0) {
    result += convertBelowThousand(integerPart);
  }

  result = result.trim() + ' Rupees';

  if (decimalPart > 0) {
    result += ' and ' + convertBelowThousand(decimalPart).trim() + ' Paise';
  }

  return result + ' Only';
}

export default numberToWords;
