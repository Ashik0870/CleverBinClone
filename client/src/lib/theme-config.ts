// Central Theme Configuration
// Change colors here and they will apply everywhere in the app

export const themeConfig = {
  // Beautiful Brand Colors - More vibrant and appealing
  brand: {
    primary: "hsl(268, 100%, 70%)",     // Bright Purple
    secondary: "hsl(200, 100%, 60%)",   // Sky Blue
    accent: "hsl(150, 80%, 50%)",       // Emerald Green
    warning: "hsl(45, 100%, 55%)",      // Golden Yellow
    danger: "hsl(355, 85%, 65%)",       // Coral Red
    info: "hsl(210, 100%, 65%)",        // Bright Blue
    success: "hsl(145, 85%, 55%)",      // Fresh Green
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

// Beautiful gradient configurations
export const gradients = {
  primary: "bg-gradient-to-br from-violet-500 via-purple-500 to-blue-500",
  secondary: "bg-gradient-to-br from-blue-500 via-cyan-500 to-teal-500",
  accent: "bg-gradient-to-br from-emerald-500 via-green-500 to-lime-500",
  warm: "bg-gradient-to-br from-orange-400 via-pink-400 to-rose-500",
  cool: "bg-gradient-to-br from-blue-400 via-indigo-500 to-purple-500",
  success: "bg-gradient-to-br from-green-400 via-emerald-500 to-teal-500",
  warning: "bg-gradient-to-br from-amber-400 via-yellow-500 to-orange-500",
  danger: "bg-gradient-to-br from-red-400 via-pink-500 to-rose-500",
  rainbow: "bg-gradient-to-br from-violet-500 via-blue-500 via-green-500 to-yellow-500",
  sunset: "bg-gradient-to-br from-orange-400 via-red-500 to-pink-600",
  ocean: "bg-gradient-to-br from-blue-400 via-cyan-500 to-teal-600",
  forest: "bg-gradient-to-br from-green-400 via-emerald-500 to-lime-600",
};

// Status colors for different states
export const statusColors = {
  draft: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300",
  active: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
  archived: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300",
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
  completed: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
};