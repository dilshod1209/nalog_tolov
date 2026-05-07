import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat('uz-UZ', {
    style: 'currency',
    currency: 'UZS',
    minimumFractionDigits: 0,
  }).format(amount);
}

// Utility rates (UZB example)
export const UTILITY_RATES = {
  electricity: 450, // per kWh
  gas: 380, // per m3
  water: 1400, // per m3
};

export const REGIONS = [
  "Tashkent", "Samarkand", "Bukhara", "Fergana", "Andijan", 
  "Namangan", "Navoi", "Kashkadarya", "Surkhandarya", 
  "Jizzakh", "Sirdarya", "Khorezm", "Karakalpakstan"
];
