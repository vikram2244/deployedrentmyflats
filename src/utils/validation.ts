import type { Listing } from '../types';

export interface ValidationErrors {
  [field: string]: string;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const cleaned = phone.trim();
  if (!cleaned) return true; // optional field
  return /^[+\d\s\-()]{7,20}$/.test(cleaned);
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too weak' | 'Weak' | 'Fair' | 'Strong' | 'Very strong';
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (!password) return { score: 0, label: 'Too weak' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;

  const labels: PasswordStrength['label'][] = [
    'Too weak',
    'Weak',
    'Fair',
    'Strong',
    'Very strong',
  ];
  return {
    score: score as PasswordStrength['score'],
    label: labels[score],
  };
}

export function validateRegistration(input: {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (input.displayName.trim().length < 2) {
    errors.displayName = 'Enter your full name (at least 2 characters).';
  } else if (input.displayName.trim().length > 100) {
    errors.displayName = 'Name must be 100 characters or fewer.';
  }

  if (!isValidEmail(input.email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (input.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }

  if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (!isValidPhone(input.phone)) {
    errors.phone = 'Enter a valid phone number (7–20 digits/characters).';
  }

  return errors;
}

export function validateEnquiryForm(input: {
  senderName: string;
  senderEmail: string;
  senderPhone: string;
  message: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (input.senderName.trim().length < 2) {
    errors.senderName = 'Please enter your name.';
  }
  if (!isValidEmail(input.senderEmail)) {
    errors.senderEmail = 'Please enter a valid email address.';
  }
  if (!isValidPhone(input.senderPhone)) {
    errors.senderPhone = 'Please enter a valid phone number.';
  }
  if (input.message.trim().length < 10) {
    errors.message = 'Please include at least 10 characters in your message.';
  } else if (input.message.trim().length > 2000) {
    errors.message = 'Message must be 2,000 characters or fewer.';
  }
  return errors;
}

export function validateContactForm(input: {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (input.name.trim().length < 2) {
    errors.name = 'Please enter your full name.';
  }
  if (!isValidEmail(input.email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!isValidPhone(input.phone)) {
    errors.phone = 'Please enter a valid phone number.';
  }
  if (input.subject.trim().length < 3) {
    errors.subject = 'Enter a brief subject (at least 3 characters).';
  }
  if (input.message.trim().length < 10) {
    errors.message = 'Write at least 10 characters so our team can assist you.';
  }
  return errors;
}

export type ListingDraftInput = Omit<
  Listing,
  'id' | 'ownerUid' | 'createdAt' | 'updatedAt' | 'adminReviewNotes' | 'featured' | 'viewsCount'
>;

export function validateListingStep(step: number, data: ListingDraftInput): ValidationErrors {
  const errors: ValidationErrors = {};

  if (step === 1 || step === 6) {
    if (data.title.trim().length < 5 || data.title.trim().length > 140) {
      errors.title = 'Title must be between 5 and 140 characters.';
    }
    if (data.description.trim().length < 20 || data.description.trim().length > 20000) {
      errors.description = 'Description must be between 20 and 20,000 characters.';
    }
    if ((data.descriptionImages?.length || 0) > 8) {
      errors.descriptionImages = 'Maximum 8 description pictures allowed per listing.';
    }
  }

  if (step === 2 || step === 6) {
    if (!Number.isInteger(data.bedrooms) || data.bedrooms < 0 || data.bedrooms > 20) {
      errors.bedrooms = 'Enter a valid bedroom count (0–20).';
    }
    if (!Number.isInteger(data.bathrooms) || data.bathrooms < 1 || data.bathrooms > 20) {
      errors.bathrooms = 'Enter at least 1 bathroom (1–20).';
    }
    if (!Number.isFinite(data.area) || data.area < 100 || data.area > 100000) {
      errors.area = 'Area must be between 100 and 100,000.';
    }
    if (
      data.carpetArea !== undefined &&
      (!Number.isFinite(data.carpetArea) || data.carpetArea < 0 || data.carpetArea > 100000)
    ) {
      errors.carpetArea = 'Carpet area must be between 0 and 100,000.';
    }
    if (
      data.balconies !== undefined &&
      (!Number.isInteger(data.balconies) || data.balconies < 0 || data.balconies > 10)
    ) {
      errors.balconies = 'Balconies must be between 0 and 10.';
    }
    if (!Number.isInteger(data.floorNumber) || data.floorNumber < 0 || data.floorNumber > 200) {
      errors.floorNumber = 'Enter a valid floor number (0–200).';
    }
    if (!Number.isInteger(data.totalFloors) || data.totalFloors < 1 || data.totalFloors > 200) {
      errors.totalFloors = 'Total floors must be between 1 and 200.';
    }
    if (data.floorNumber > data.totalFloors) {
      errors.floorNumber = 'Floor number cannot exceed total floors in the building.';
    }
  }

  if (step === 3 || step === 6) {
    if (data.address.trim().length < 5 || data.address.trim().length > 240) {
      errors.address = 'Street address must be 5 to 240 characters.';
    }
    if (data.locality.trim().length < 2 || data.locality.trim().length > 100) {
      errors.locality = 'Enter the neighbourhood or locality.';
    }
    if (data.city.trim().length < 2 || data.city.trim().length > 80) {
      errors.city = 'Enter the city.';
    }
    if (data.state.trim().length < 2 || data.state.trim().length > 80) {
      errors.state = 'Enter the state or region.';
    }
    if (data.postalCode.trim().length < 3 || data.postalCode.trim().length > 20) {
      errors.postalCode = 'Enter a valid postal / PIN code.';
    }
    if (data.country.trim().length < 2 || data.country.trim().length > 80) {
      errors.country = 'Enter the country.';
    }
  }

  if (step === 4 || step === 6) {
    if (data.imageUrls.length === 0) {
      errors.imageUrls = 'Add at least one photograph of the flat.';
    } else if (data.imageUrls.length > 12) {
      errors.imageUrls = 'Maximum 12 photographs allowed per listing.';
    }
    const videoList = data.videos || [];
    if (videoList.length > 6) {
      errors.videos = 'Maximum 6 walkthrough videos allowed per listing.';
    } else {
      for (const vid of videoList) {
        const u = (vid.url || '').trim();
        if (!u) {
          errors.videos = 'Each video entry must have a valid video URL.';
          break;
        }
        const isRelativeVideo = u.startsWith('/') && !u.startsWith('//');
        const isHttpVideo = /^https?:\/\//i.test(u);
        if ((!isRelativeVideo && !isHttpVideo) || u.length > 1000) {
          errors.videos =
            'Each video must use a valid https:// link (MP4, YouTube, Vimeo) or /videos/ path (max 1,000 chars).';
          break;
        }
      }
    }
    const videoUrl = (data.videoUrl || '').trim();
    if (videoUrl) {
      const isRelativeVideo = videoUrl.startsWith('/') && !videoUrl.startsWith('//');
      const isHttpVideo = /^https?:\/\//i.test(videoUrl);
      if (!isRelativeVideo && !isHttpVideo) {
        errors.videoUrl = 'Enter a valid https:// video link (MP4, YouTube, Vimeo) or /videos/ path.';
      } else if (videoUrl.length > 1000) {
        errors.videoUrl = 'Video URL must be 1,000 characters or fewer.';
      }
    }
  }

  if (step === 5 || step === 6) {
    if (!Number.isFinite(data.price) || data.price <= 0 || data.price > 10000000000) {
      errors.price = 'Enter a valid price greater than 0.';
    }
    if (
      data.securityDeposit !== undefined &&
      (!Number.isFinite(data.securityDeposit) || data.securityDeposit < 0 || data.securityDeposit > 1000000000)
    ) {
      errors.securityDeposit = 'Security deposit must be 0 or greater.';
    }
    if (
      data.maintenanceFee !== undefined &&
      (!Number.isFinite(data.maintenanceFee) || data.maintenanceFee < 0 || data.maintenanceFee > 10000000)
    ) {
      errors.maintenanceFee = 'Maintenance fee must be 0 or greater.';
    }
    if (data.ownerName.trim().length < 2) {
      errors.ownerName = 'Enter the owner or contact display name.';
    }
    if (data.ownerContactVisible) {
      if (data.ownerEmail && !isValidEmail(data.ownerEmail)) {
        errors.ownerEmail = 'Enter a valid public contact email.';
      }
      if (data.ownerPhone && !isValidPhone(data.ownerPhone)) {
        errors.ownerPhone = 'Enter a valid public contact phone.';
      }
      if (!data.ownerEmail.trim() && !data.ownerPhone.trim()) {
        errors.ownerPhone = 'Provide a phone number or email when public contact display is enabled.';
      }
    }
  }

  return errors;
}

export function validateImageFile(file: { type: string; size: number }): string | null {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    return 'Only JPEG, PNG, and WebP images are supported.';
  }
  const maxBytes = 5 * 1024 * 1024;
  if (file.size <= 0 || file.size > maxBytes) {
    return 'Image size must be 5 MB or smaller.';
  }
  return null;
}
