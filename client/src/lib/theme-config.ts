// Central Theme Configuration
// Change colors here and they will apply everywhere in the app

export const themeConfig = {
  // Brand Colors
  brand: {
    primary: "hsl(262, 83%, 58%)",      // Purple
    secondary: "hsl(196, 93%, 49%)",    // Blue
    accent: "hsl(142, 76%, 36%)",       // Green
    warning: "hsl(45, 93%, 47%)",       // Yellow
    danger: "hsl(0, 84%, 60%)",         // Red
  },
  
  // Light Theme
  light: {
    background: "hsl(0, 0%, 100%)",
    foreground: "hsl(240, 10%, 3.9%)",
    card: "hsl(0, 0%, 100%)",
    cardForeground: "hsl(240, 10%, 3.9%)",
    popover: "hsl(0, 0%, 100%)",
    popoverForeground: "hsl(240, 10%, 3.9%)",
    primary: "hsl(262, 83%, 58%)",
    primaryForeground: "hsl(210, 40%, 98%)",
    secondary: "hsl(240, 4.8%, 95.9%)",
    secondaryForeground: "hsl(240, 5.9%, 10%)",
    muted: "hsl(240, 4.8%, 95.9%)",
    mutedForeground: "hsl(240, 3.8%, 46.1%)",
    accent: "hsl(240, 4.8%, 95.9%)",
    accentForeground: "hsl(240, 5.9%, 10%)",
    destructive: "hsl(0, 84.2%, 60.2%)",
    destructiveForeground: "hsl(210, 40%, 98%)",
    border: "hsl(240, 5.9%, 90%)",
    input: "hsl(240, 5.9%, 90%)",
    ring: "hsl(262, 83%, 58%)",
    radius: "0.5rem",
  },
  
  // Dark Theme
  dark: {
    background: "hsl(240, 10%, 3.9%)",
    foreground: "hsl(0, 0%, 98%)",
    card: "hsl(240, 10%, 3.9%)",
    cardForeground: "hsl(0, 0%, 98%)",
    popover: "hsl(240, 10%, 3.9%)",
    popoverForeground: "hsl(0, 0%, 98%)",
    primary: "hsl(262, 83%, 58%)",
    primaryForeground: "hsl(210, 40%, 98%)",
    secondary: "hsl(240, 3.7%, 15.9%)",
    secondaryForeground: "hsl(0, 0%, 98%)",
    muted: "hsl(240, 3.7%, 15.9%)",
    mutedForeground: "hsl(240, 5%, 64.9%)",
    accent: "hsl(240, 3.7%, 15.9%)",
    accentForeground: "hsl(0, 0%, 98%)",
    destructive: "hsl(0, 62.8%, 30.6%)",
    destructiveForeground: "hsl(0, 0%, 98%)",
    border: "hsl(240, 3.7%, 15.9%)",
    input: "hsl(240, 3.7%, 15.9%)",
    ring: "hsl(262, 83%, 58%)",
    radius: "0.5rem",
  }
};

// Gradient configurations
export const gradients = {
  primary: "bg-gradient-to-r from-purple-500 to-blue-500",
  secondary: "bg-gradient-to-r from-blue-500 to-green-500",
  accent: "bg-gradient-to-r from-green-500 to-yellow-500",
  warm: "bg-gradient-to-r from-orange-400 to-pink-400",
  cool: "bg-gradient-to-r from-blue-400 to-purple-400",
  success: "bg-gradient-to-r from-green-400 to-blue-500",
  warning: "bg-gradient-to-r from-yellow-400 to-orange-500",
  danger: "bg-gradient-to-r from-red-400 to-pink-500",
};

// Status colors for different states
export const statusColors = {
  draft: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300",
  active: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
  archived: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300",
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
  completed: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
};