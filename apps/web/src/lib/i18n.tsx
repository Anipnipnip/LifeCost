import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type Language = "en" | "id";

const STORAGE_KEY = "lifecost-lang";

export interface TranslationDictionary {
  common: {
    brandName: string;
    tagline: string;
    skipToContent: string;
    footerDisclaimer: string;
    allRightsReserved: string;
    openMenu: string;
    closeMenu: string;
    themeLabel: string;
    sampleBadge: string;
    publishedBadge: string;
    collected: string;
    quality: string;
    illustrativeSample: string;
    monthShort: string;
    yearShort: string;
    noData: string;
    notComparable: string;
    loading: string;
    allRegions: string;
    showIdr: string;
    approxIdr: string;
    switchToLight: string;
    switchToDark: string;
    switchToSystem: string;
    languageLabel: string;
    more: string;
  };
  nav: {
    explore: string;
    compare: string;
    calculator: string;
    methodology: string;
    account: string;
    signIn: string;
    register: string;
  };
  home: {
    lead: string;
    ctaExplore: string;
    ctaSimulate: string;
    sampleNote: string;
    statCities: string;
    statCountries: string;
    statCategories: string;
    overviewLabel: string;
    about: {
      title: string;
      body: string;
      sourceTitle: string;
      sourceBody: string;
      disclaimer: string;
    };
    features: {
      title: string;
      body: string;
    }[];
  };
  explore: {
    headline: string;
    searchLabel: string;
    searchPlaceholder: string;
    noMatchPrefix: string;
    apiError: string;
    monthlyBasketLabel: string;
    annualEstimateLabel: string;
    categoryBreakdownTitle: string;
    cityDetailMonthly: string;
    cityDetailAnnual: string;
    cityDetailPer: string;
    cityDetailEstimateNote: string;
    compareFromCity: string;
    cityDetail: string;
    simulateInCity: string;
    viewModeGallery: string;
    viewModeDirectory: string;
    galleryAriaLabel: string;
    galleryPrev: string;
    galleryNext: string;
    selectedDestination: string;
    sortByIndex: string;
    sortByName: string;
    sortByIdr: string;
    colCity: string;
    colCurrency: string;
    colIndex: string;
    colMonthlyLocal: string;
    colMonthlyIdr: string;
    colActions: string;
    citiesCount: string;
    regionNames: Record<string, string>;
  };
  compare: {
    title: string;
    tryCalculator: string;
    baseCity: string;
    targetCity: string;
    swapCities: string;
    swapLabel: string;
    loadingCities: string;
    apiError: string;
    pickDifferent: string;
    comparing: string;
    monthlyLabel: string;
    observedLabel: string;
    ratioLabel: string;
    sameCurrency: string;
    usdNormalized: string;
    comparableLabel: string;
    missingLabel: string;
    colCategory: string;
    colDifference: string;
    footnote: string;
  };
  calculator: {
    title: string;
    compareCities: string;
    cityLabel: string;
    incomeLabelPrefix: string;
    localCurrencyFallback: string;
    householdLabel: string;
    decreaseHousehold: string;
    increaseHousehold: string;
    overridesTitle: string;
    clearOverrides: string;
    recalculate: string;
    calculating: string;
    takeHomeNote: string;
    chooseCityStart: string;
    essentialsMonth: string;
    perYearSuffix: string;
    leftAfterEssentials: string;
    savingsRateLabel: string;
    dataCoverageLabel: string;
    providedLabel: string;
    missingLabel: string;
    colCategory: string;
    colRule: string;
    colMonthly: string;
    basisSample: string;
    basisOverride: string;
    basisMissing: string;
    warningsTitle: string;
    assumptionsPrefix: string;
    rulesLabel: string;
    saveSimulation: string;
    savedSimulation: string;
    signInToSave: string;
    profileNote: string;
    convertedNote: string;
  };
  methodology: {
    title: string;
    lead: string;
    groups: {
      tag: string;
      title: string;
      items: string[];
    }[];
    honestNote: string;
    referencesTitle: string;
    referencesLead: string;
    photoCreditsTitle: string;
    photoCreditsLead: string;
  };
  account: {
    title: string;
    subtitle: string;
    signIn: string;
    createAccount: string;
    email: string;
    passwordHint: string;
    working: string;
    signedIn: string;
    memberSince: string;
    signOut: string;
    savedLocations: string;
    chooseCityPlaceholder: string;
    labelOptional: string;
    save: string;
    noSavedLocations: string;
    remove: string;
    savedSimulations: string;
    noSavedSimulations: string;
    deleteBtn: string;
    profileTitle: string;
    profileSubtitle: string;
    emailVerifiedBadge: string;
    saveChanges: string;
    saving: string;
    profileSaved: string;
    salaryChangeNote: string;
  };
  auth: {
    registerTitle: string;
    registerSubtitle: string;
    loginTitle: string;
    loginSubtitle: string;
    fullName: string;
    nickname: string;
    nicknameHint: string;
    email: string;
    password: string;
    passwordHint: string;
    confirmPassword: string;
    originCity: string;
    originCountry: string;
    chooseCountry: string;
    salaryLabel: string;
    salaryHint: string;
    salaryCurrency: string;
    createAccount: string;
    creatingAccount: string;
    signIn: string;
    signingIn: string;
    haveAccount: string;
    noAccount: string;
    forgotPassword: string;
    errRequired: string;
    errEmail: string;
    errPasswordShort: string;
    errPasswordMismatch: string;
    errSalary: string;
    checkEmailTitle: string;
    /** Contains {email}. */
    checkEmailBody: string;
    resendEmail: string;
    resending: string;
    resentOk: string;
    devLinkLabel: string;
    emailNotVerified: string;
    verifyingTitle: string;
    verifySuccessTitle: string;
    verifySuccessBody: string;
    verifyFailedTitle: string;
    verifyFailedBody: string;
    goToLogin: string;
    forgotTitle: string;
    forgotSubtitle: string;
    sendResetLink: string;
    sending: string;
    forgotSentTitle: string;
    forgotSentBody: string;
    resetTitle: string;
    resetSubtitle: string;
    newPassword: string;
    resetPasswordButton: string;
    resetting: string;
    resetSuccessTitle: string;
    resetSuccessBody: string;
    resetInvalidTitle: string;
    resetInvalidBody: string;
    backToLogin: string;
    requestNewResetLink: string;
    tooManyRequests: string;
    genericError: string;
    invalidCredentials: string;
    deliveryFailed: string;
  };
  notFound: {
    title: string;
    body: string;
    backToExplore: string;
  };
  cityPage: {
    backToExplore: string;
    monthlyEstimate: string;
    annualEstimate: string;
    perAdult: string;
    breakdown: string;
    measurementLabel: string;
    disclaimer: string;
    sourceNote: string;
    simulateBtn: string;
    compareBtn: string;
  };
  categories: Record<string, string>;
}

const dictionaries: Record<Language, TranslationDictionary> = {
  en: {
    common: {
      brandName: "LifeCost",
      tagline: "Know the cost before you move.",
      skipToContent: "Skip to content",
      footerDisclaimer:
        "Figures are editorial estimates, not market quotes or financial advice.",
      allRightsReserved: "All rights reserved.",
      openMenu: "Open menu",
      closeMenu: "Close menu",
      themeLabel: "Appearance",
      sampleBadge: "Estimate",
      publishedBadge: "Published",
      collected: "Date",
      quality: "Quality",
      illustrativeSample: "estimate",
      monthShort: "/ mo",
      yearShort: "/ yr",
      noData: "No data",
      notComparable: "N/A",
      loading: "Loading…",
      allRegions: "All",
      showIdr: "IDR",
      approxIdr: "≈",
      switchToLight: "Light theme",
      switchToDark: "Dark theme",
      switchToSystem: "System theme",
      languageLabel: "Language",
      more: "More",
    },
    nav: {
      explore: "Explore",
      compare: "Compare",
      calculator: "Calculator",
      methodology: "Data",
      account: "Account",
      signIn: "Sign in",
      register: "Register",
    },
    home: {
      lead: "Explore living costs in cities around the world, compare two destinations side by side, and estimate how much of your income could remain after essentials.",
      ctaExplore: "Start exploring",
      ctaSimulate: "Simulate my budget",
      sampleNote:
        "Figures are editorial estimates calibrated to public references, not live market prices.",
      statCities: "kota",
      statCountries: "negara",
      statCategories: "kategori",
      overviewLabel: "Overview",
      about: {
        title: "What is LifeCost?",
        body: "LifeCost shows estimated monthly living costs across cities worldwide — rent, food, transport, healthcare, utilities, education, and entertainment — so you can compare and plan before relocating or working in a new city. Click any city to see a full category breakdown.",
        sourceTitle: "Data sources",
        sourceBody:
          "All figures are editorial estimates calibrated against public references: government statistics (BPS Indonesia, DOSM Malaysia), news reporting, and cost-of-living summaries. Exchange rates use an ECB snapshot (Frankfurter) dated 3 December 2026. The full reference list is on the Data page.",
        disclaimer:
          "All figures are estimates — not recorded market prices, not official quotes, and not financial advice. Use them as a starting point for planning, not as final figures.",
      },
      features: [
        {
          title: "Explore",
          body: "Rotate the landmark gallery yourself, or browse by region, to see a city's monthly cost.",
        },
        {
          title: "Compare",
          body: "Put two cities side by side, category by category, with missing data shown as missing.",
        },
        {
          title: "Simulate",
          body: "Enter your income and household size to see what could be left after essentials.",
        },
      ],
    },
    explore: {
      headline: "Explore destinations",
      searchLabel: "Search a country or city",
      searchPlaceholder: "Search city, country, or currency…",
      noMatchPrefix: "No match for",
      apiError: "API unreachable on port 4000.",
      monthlyBasketLabel: "Monthly",
      annualEstimateLabel: "Yearly",
      categoryBreakdownTitle: "Category breakdown",
      cityDetailMonthly: "Monthly estimate",
      cityDetailAnnual: "Yearly estimate",
      cityDetailPer: "per adult",
      cityDetailEstimateNote:
        "Editorial estimate — not a market quote. See Data page for references.",
      compareFromCity: "Compare",
      cityDetail: "Full detail",
      simulateInCity: "Calculator",
      viewModeGallery: "Landmarks",
      viewModeDirectory: "By Region",
      galleryAriaLabel: "Rotating gallery of city landmarks",
      galleryPrev: "Rotate to previous city",
      galleryNext: "Rotate to next city",
      selectedDestination: "Selected destination",
      sortByIndex: "Index",
      sortByName: "A–Z",
      sortByIdr: "IDR",
      colCity: "City",
      colCurrency: "Cur",
      colIndex: "Idx",
      colMonthlyLocal: "Monthly",
      colMonthlyIdr: "IDR Eqv.",
      colActions: "Action",
      citiesCount: "cities",
      regionNames: {
        All: "All",
        Asia: "Asia",
        Europe: "Europe",
        Americas: "Americas",
        Oceania: "Oceania",
        Africa: "Africa",
      },
    },
    compare: {
      title: "Compare cities",
      tryCalculator: "Calculator →",
      baseCity: "Base city",
      targetCity: "Target city",
      swapCities: "Swap",
      swapLabel: "Swap base and target cities",
      loadingCities: "Loading cities…",
      apiError: "API unreachable on port 4000.",
      pickDifferent: "Select two different cities.",
      comparing: "Comparing…",
      monthlyLabel: "Monthly basket",
      observedLabel: "categories",
      ratioLabel: "Ratio",
      sameCurrency: "Same currency",
      usdNormalized: "USD basis",
      comparableLabel: "comparable",
      missingLabel: "missing",
      colCategory: "Category",
      colDifference: "Diff",
      footnote:
        "IDR uses a dated FX snapshot (2026-12-03). Missing items are excluded, never zero.",
    },
    calculator: {
      title: "Budget & salary simulator",
      compareCities: "Compare →",
      cityLabel: "City",
      incomeLabelPrefix: "Net monthly income",
      localCurrencyFallback: "local",
      householdLabel: "Household size",
      decreaseHousehold: "Decrease household size",
      increaseHousehold: "Increase household size",
      overridesTitle: "Category overrides",
      clearOverrides: "Reset",
      recalculate: "Calculate",
      calculating: "Calculating…",
      takeHomeNote: "Net take-home pay assumed; local taxes are not modelled.",
      chooseCityStart: "Select a city to calculate.",
      essentialsMonth: "Essentials / mo",
      perYearSuffix: "/ yr",
      leftAfterEssentials: "Remaining",
      savingsRateLabel: "Savings",
      dataCoverageLabel: "Coverage",
      providedLabel: "ok",
      missingLabel: "missing",
      colCategory: "Category",
      colRule: "Basis",
      colMonthly: "Monthly",
      basisSample: "Estimate",
      basisOverride: "Custom",
      basisMissing: "No data",
      warningsTitle: "Notices",
      assumptionsPrefix: "Assumptions",
      rulesLabel: "rules",
      saveSimulation: "Save scenario",
      savedSimulation: "Saved",
      signInToSave: "Sign in to save",
      profileNote: "Prefilled from your registered salary:",
      convertedNote: "converted at the FX snapshot of 2026-12-03",
    },
    methodology: {
      title: "Data & methodology",
      lead: "Core principles behind every LifeCost number.",
      groups: [
        {
          tag: "01 · Provenance",
          title: "Source & quality tags",
          items: [
            "Every figure carries source, date, and dataset kind.",
            "Current figures are editorial estimates calibrated to public references (listed below), not observed prices.",
            "Globe boundaries do not imply full city pricing.",
          ],
        },
        {
          tag: "02 · Integrity",
          title: "Honest gaps & currency",
          items: [
            "Missing categories stay excluded — never zero.",
            "Stored in integer minor units of local currency.",
            "IDR & USD conversions use an FX snapshot dated 2026-12-03.",
          ],
        },
        {
          tag: "03 · Simulation",
          title: "Versioned rules (v1.0.0)",
          items: [
            "Calculations run on user-entered take-home pay.",
            "Not financial advice or an official tax calculator.",
            "Saved scenarios store their exact rules version.",
          ],
        },
      ],
      honestNote:
        "These are estimates, not observed prices. Cities not covered by a listed reference are estimated from general knowledge and should be verified before you act on them. A licensed dataset pipeline is still pending.",
      referencesTitle: "Reference sources",
      referencesLead:
        "Public sources used to sanity-check the estimates, retrieved on 2026-12-03. No third-party dataset is copied or redistributed.",
      photoCreditsTitle: "Photo credits",
      photoCreditsLead:
        "Landmark photos come from Wikimedia Commons and Wikipedia and are used under their free licences. Each entry links to the original file and its licence.",
    },
    account: {
      title: "Account",
      subtitle: "Saved cities and budget scenarios (stored in server memory).",
      signIn: "Sign in",
      createAccount: "Register",
      email: "Email",
      passwordHint: "Password (8+ chars)",
      working: "Working…",
      signedIn: "Signed in",
      memberSince: "Since",
      signOut: "Sign out",
      savedLocations: "Saved cities",
      chooseCityPlaceholder: "Choose a city…",
      labelOptional: "Label",
      save: "Save",
      noSavedLocations: "No saved cities.",
      remove: "Remove",
      savedSimulations: "Saved scenarios",
      noSavedSimulations: "No saved scenarios yet.",
      deleteBtn: "Delete",
      profileTitle: "Your profile",
      profileSubtitle:
        "LifeCost uses this to compare destinations against where you live now.",
      emailVerifiedBadge: "Email verified",
      saveChanges: "Save changes",
      saving: "Saving…",
      profileSaved: "Profile saved.",
      salaryChangeNote:
        "Your salary is only used for your own comparisons. Update it whenever it changes.",
    },
    auth: {
      registerTitle: "Create your account",
      registerSubtitle:
        "Tell us where you are starting from, so LifeCost can compare your next move.",
      loginTitle: "Welcome back",
      loginSubtitle: "Sign in to keep exploring destinations.",
      fullName: "Full name",
      nickname: "Nickname",
      nicknameHint: "What should we call you?",
      email: "Email",
      password: "Password",
      passwordHint: "At least 8 characters.",
      confirmPassword: "Confirm password",
      originCity: "City you live in",
      originCountry: "Country",
      chooseCountry: "Choose a country",
      salaryLabel: "Current monthly salary",
      salaryHint: "You can change this later in your profile.",
      salaryCurrency: "Currency",
      createAccount: "Create account",
      creatingAccount: "Creating account…",
      signIn: "Sign in",
      signingIn: "Signing in…",
      haveAccount: "Already have an account?",
      noAccount: "New to LifeCost?",
      forgotPassword: "Forgot password?",
      errRequired: "This field is required.",
      errEmail: "Enter a valid email address.",
      errPasswordShort: "Use at least 8 characters.",
      errPasswordMismatch: "The passwords do not match.",
      errSalary:
        "Enter the salary as a plain number, e.g. 15000000 or 4500.50.",
      checkEmailTitle: "Check your email",
      checkEmailBody:
        "We sent a verification link to {email}. Open it to activate your account, then sign in.",
      resendEmail: "Send the link again",
      resending: "Sending…",
      resentOk: "If that address can be verified, a new link is on its way.",
      devLinkLabel: "Development mode: no email is sent. Open the link here",
      emailNotVerified:
        "Please verify your email first. Check your inbox for the link.",
      verifyingTitle: "Verifying your email…",
      verifySuccessTitle: "Email verified",
      verifySuccessBody: "Your account is active. You can sign in now.",
      verifyFailedTitle: "This link did not work",
      verifyFailedBody:
        "The verification link is invalid or has expired. Sign in to request a new one.",
      goToLogin: "Go to sign in",
      forgotTitle: "Forgot your password?",
      forgotSubtitle:
        "Enter your email and we will send a link to choose a new password.",
      sendResetLink: "Send reset link",
      sending: "Sending…",
      forgotSentTitle: "Check your email",
      forgotSentBody:
        "If an account exists for {email}, a reset link is on its way. It works once and expires in 1 hour.",
      resetTitle: "Choose a new password",
      resetSubtitle: "Pick a password you have not used elsewhere.",
      newPassword: "New password",
      resetPasswordButton: "Save new password",
      resetting: "Saving…",
      resetSuccessTitle: "Password updated",
      resetSuccessBody:
        "You have been signed out everywhere. Sign in with your new password.",
      resetInvalidTitle: "This link did not work",
      resetInvalidBody:
        "The reset link is invalid, already used, or has expired.",
      backToLogin: "Back to sign in",
      requestNewResetLink: "Request a new link",
      tooManyRequests: "Too many attempts. Please wait a little and try again.",
      genericError: "Something went wrong. Please try again.",
      invalidCredentials: "Email or password is incorrect.",
      deliveryFailed:
        "We could not send the email. Please try again in a moment.",
    },
    notFound: {
      title: "Page not found.",
      body: "This route does not exist.",
      backToExplore: "Back to Explore",
    },
    cityPage: {
      backToExplore: "← All cities",
      monthlyEstimate: "Monthly estimate",
      annualEstimate: "Annual estimate",
      perAdult: "per adult · 1 person",
      breakdown: "Category breakdown",
      measurementLabel: "What's included",
      disclaimer:
        "All figures are editorial estimates calibrated to public references. Not recorded market prices, not official quotes, and not financial advice.",
      sourceNote:
        "FX snapshot: ECB via Frankfurter, 3 Dec 2026. Full references on the Data page.",
      simulateBtn: "Calculator",
      compareBtn: "Compare cities",
    },
    categories: {
      HOUSING: "Housing (1BR)",
      FOOD: "Food & Groceries",
      TRANSPORT: "Transport",
      HEALTHCARE: "Healthcare",
      UTILITIES: "Utilities",
      EDUCATION: "Education",
      ENTERTAINMENT: "Leisure",
    },
  },
  id: {
    common: {
      brandName: "LifeCost",
      tagline: "Ketahui biayanya sebelum Anda pindah.",
      skipToContent: "Lewati ke konten",
      footerDisclaimer:
        "Angka berupa estimasi editorial — bukan harga pasar aktual atau nasihat keuangan.",
      allRightsReserved: "Hak cipta dilindungi.",
      openMenu: "Buka menu",
      closeMenu: "Tutup menu",
      themeLabel: "Tampilan",
      sampleBadge: "Estimasi",
      publishedBadge: "Terpublikasi",
      collected: "Tgl",
      quality: "Kualitas",
      illustrativeSample: "estimasi",
      monthShort: "/ bln",
      yearShort: "/ thn",
      noData: "Kosong",
      notComparable: "N/A",
      loading: "Memuat…",
      allRegions: "Semua",
      showIdr: "IDR",
      approxIdr: "≈",
      switchToLight: "Tema terang",
      switchToDark: "Tema gelap",
      switchToSystem: "Tema sistem",
      languageLabel: "Bahasa",
      more: "Lainnya",
    },
    nav: {
      explore: "Jelajahi",
      compare: "Bandingkan",
      calculator: "Kalkulator",
      methodology: "Data",
      account: "Akun",
      signIn: "Masuk",
      register: "Daftar",
    },
    home: {
      lead: "Jelajahi biaya hidup di berbagai kota dunia, bandingkan dua destinasi berdampingan, dan perkirakan sisa penghasilan Anda setelah kebutuhan pokok.",
      ctaExplore: "Mulai menjelajah",
      ctaSimulate: "Simulasikan anggaran",
      sampleNote:
        "Angka berupa estimasi editorial yang dikalibrasi dengan referensi publik, bukan harga pasar terkini.",
      statCities: "kota",
      statCountries: "negara",
      statCategories: "kategori",
      overviewLabel: "Ringkasan",
      about: {
        title: "Apa itu LifeCost?",
        body: "LifeCost menampilkan perkiraan biaya hidup bulanan di kota-kota dunia — sewa, makanan, transportasi, kesehatan, utilitas, pendidikan, dan hiburan — agar kamu bisa membandingkan dan merencanakan sebelum pindah atau bekerja di kota baru. Klik kota mana pun untuk melihat rincian per kategori.",
        sourceTitle: "Sumber data",
        sourceBody:
          "Angka-angka ini adalah estimasi editorial yang dikalibrasi dari referensi publik: statistik pemerintah (BPS Indonesia, DOSM Malaysia), berita, dan ringkasan biaya hidup. Kurs valuta asing menggunakan snapshot ECB (Frankfurter) per 3 Desember 2026. Daftar referensi lengkap tersedia di halaman Data.",
        disclaimer:
          "Semua angka adalah perkiraan — bukan harga pasar yang tercatat, bukan kutipan resmi, dan bukan nasihat keuangan. Gunakan sebagai titik awal untuk perencanaan, bukan angka pasti.",
      },
      features: [
        {
          title: "Jelajahi",
          body: "Putar sendiri galeri landmark, atau telusuri per kawasan, untuk melihat biaya bulanan kota.",
        },
        {
          title: "Bandingkan",
          body: "Sandingkan dua kota per kategori, dengan data yang tidak tersedia tetap ditandai tidak tersedia.",
        },
        {
          title: "Simulasi",
          body: "Masukkan penghasilan dan jumlah anggota rumah tangga untuk melihat perkiraan sisa setelah kebutuhan pokok.",
        },
      ],
    },
    explore: {
      headline: "Jelajahi destinasi",
      searchLabel: "Cari negara atau kota",
      searchPlaceholder: "Cari kota, negara, mata uang…",
      noMatchPrefix: "Tidak ada hasil untuk",
      apiError: "API tidak terjangkau di port 4000.",
      monthlyBasketLabel: "Bulanan",
      annualEstimateLabel: "Tahunan",
      categoryBreakdownTitle: "Rincian per kategori",
      cityDetailMonthly: "Estimasi bulanan",
      cityDetailAnnual: "Estimasi tahunan",
      cityDetailPer: "per orang dewasa",
      cityDetailEstimateNote:
        "Estimasi editorial — bukan harga pasar. Lihat halaman Data untuk referensi.",
      compareFromCity: "Bandingkan",
      cityDetail: "Detail lengkap",
      simulateInCity: "Kalkulator",
      viewModeGallery: "Landmark",
      viewModeDirectory: "Per Kawasan",
      galleryAriaLabel: "Galeri landmark kota yang dapat diputar",
      galleryPrev: "Putar ke kota sebelumnya",
      galleryNext: "Putar ke kota berikutnya",
      selectedDestination: "Destinasi terpilih",
      sortByIndex: "Indeks",
      sortByName: "A–Z",
      sortByIdr: "IDR",
      colCity: "Kota",
      colCurrency: "Uang",
      colIndex: "Idx",
      colMonthlyLocal: "Bulanan",
      colMonthlyIdr: "Ekuiv. IDR",
      colActions: "Aksi",
      citiesCount: "kota",
      regionNames: {
        All: "Semua",
        Asia: "Asia",
        Europe: "Eropa",
        Americas: "Amerika",
        Oceania: "Oseania",
        Africa: "Afrika",
      },
    },
    compare: {
      title: "Bandingkan kota",
      tryCalculator: "Kalkulator →",
      baseCity: "Kota asal",
      targetCity: "Kota tujuan",
      swapCities: "Tukar",
      swapLabel: "Tukar kota asal dan tujuan",
      loadingCities: "Memuat kota…",
      apiError: "API tidak terjangkau di port 4000.",
      pickDifferent: "Pilih dua kota yang berbeda.",
      comparing: "Membandingkan…",
      monthlyLabel: "Total bulanan",
      observedLabel: "kategori",
      ratioLabel: "Rasio",
      sameCurrency: "Mata uang sama",
      usdNormalized: "Basis USD",
      comparableLabel: "sebanding",
      missingLabel: "kosong",
      colCategory: "Kategori",
      colDifference: "Selisih",
      footnote:
        "Kurs IDR memakai snapshot 2026-12-03. Kategori kosong dikeluarkan, bukan nol.",
    },
    calculator: {
      title: "Simulator anggaran & gaji",
      compareCities: "Bandingkan →",
      cityLabel: "Kota",
      incomeLabelPrefix: "Gaji bersih / bulan",
      localCurrencyFallback: "lokal",
      householdLabel: "Anggota keluarga",
      decreaseHousehold: "Kurangi jumlah anggota keluarga",
      increaseHousehold: "Tambah jumlah anggota keluarga",
      overridesTitle: "Sesuaikan kategori",
      clearOverrides: "Reset",
      recalculate: "Hitung",
      calculating: "Menghitung…",
      takeHomeNote:
        "Berbasis gaji bersih; pajak penghasilan lokal tidak dimodelkan.",
      chooseCityStart: "Pilih kota untuk menghitung.",
      essentialsMonth: "Kebutuhan / bln",
      perYearSuffix: "/ thn",
      leftAfterEssentials: "Sisa",
      savingsRateLabel: "Tabungan",
      dataCoverageLabel: "Cakupan",
      providedLabel: "ada",
      missingLabel: "kosong",
      colCategory: "Kategori",
      colRule: "Dasar",
      colMonthly: "Bulanan",
      basisSample: "Estimasi",
      basisOverride: "Kustom",
      basisMissing: "Kosong",
      warningsTitle: "Catatan",
      assumptionsPrefix: "Asumsi",
      rulesLabel: "aturan",
      saveSimulation: "Simpan skenario",
      savedSimulation: "Tersimpan",
      signInToSave: "Masuk untuk simpan",
      profileNote: "Terisi dari gaji yang kamu daftarkan:",
      convertedNote: "dikonversi dengan snapshot kurs 2026-12-03",
    },
    methodology: {
      title: "Data & metodologi",
      lead: "Prinsip inti di balik setiap angka LifeCost.",
      groups: [
        {
          tag: "01 · Sumber",
          title: "Label sumber & kualitas",
          items: [
            "Setiap angka menyimpan sumber, tanggal, dan jenis data.",
            "Angka saat ini adalah estimasi editorial yang dikalibrasi dengan referensi publik (daftar di bawah), bukan harga yang diamati.",
            "Wilayah di peta tidak berarti data harga kota tersedia.",
          ],
        },
        {
          tag: "02 · Integritas",
          title: "Data kosong & mata uang",
          items: [
            "Kategori kosong tidak dihitung — bukan bernilai nol.",
            "Disimpan dalam satuan minor bulat mata uang lokal.",
            "Konversi IDR & USD memakai snapshot kurs per 2026-12-03.",
          ],
        },
        {
          tag: "03 · Simulasi",
          title: "Aturan berversi (v1.0.0)",
          items: [
            "Kalkulasi memakai gaji bersih input pengguna.",
            "Bukan nasihat keuangan atau kalkulator pajak resmi.",
            "Skenario tersimpan mencatat versi aturan yang dipakai.",
          ],
        },
      ],
      honestNote:
        "Estimasi ini bukan harga yang diamati. Kota di luar daftar referensi diestimasi dari pengetahuan umum dan perlu diverifikasi sebelum dipakai mengambil keputusan. Pipeline dataset berlisensi masih menunggu.",
      referencesTitle: "Sumber referensi",
      referencesLead:
        "Sumber publik yang dipakai untuk menguji kewajaran estimasi, diambil pada 2026-12-03. Tidak ada dataset pihak ketiga yang disalin atau didistribusikan ulang.",
      photoCreditsTitle: "Kredit foto",
      photoCreditsLead:
        "Foto landmark berasal dari Wikimedia Commons dan Wikipedia dan dipakai sesuai lisensi bebasnya. Setiap entri menautkan ke berkas asli beserta lisensinya.",
    },
    account: {
      title: "Akun",
      subtitle: "Kota dan skenario tersimpan (disimpan di memori server).",
      signIn: "Masuk",
      createAccount: "Daftar",
      email: "Email",
      passwordHint: "Kata sandi (8+ karakter)",
      working: "Memproses…",
      signedIn: "Masuk sebagai",
      memberSince: "Sejak",
      signOut: "Keluar",
      savedLocations: "Kota tersimpan",
      chooseCityPlaceholder: "Pilih kota…",
      labelOptional: "Label",
      save: "Simpan",
      noSavedLocations: "Belum ada kota tersimpan.",
      remove: "Hapus",
      savedSimulations: "Skenario tersimpan",
      noSavedSimulations: "Belum ada skenario tersimpan.",
      deleteBtn: "Hapus",
      profileTitle: "Profil Anda",
      profileSubtitle:
        "LifeCost memakai data ini untuk membandingkan destinasi dengan tempat Anda tinggal sekarang.",
      emailVerifiedBadge: "Email terverifikasi",
      saveChanges: "Simpan perubahan",
      saving: "Menyimpan…",
      profileSaved: "Profil tersimpan.",
      salaryChangeNote:
        "Gaji hanya dipakai untuk perbandingan Anda sendiri. Perbarui kapan pun gaji Anda berubah.",
    },
    auth: {
      registerTitle: "Buat akun Anda",
      registerSubtitle:
        "Ceritakan posisi Anda sekarang, supaya LifeCost bisa membandingkan langkah pindah berikutnya.",
      loginTitle: "Selamat datang kembali",
      loginSubtitle: "Masuk untuk melanjutkan menjelajahi destinasi.",
      fullName: "Nama lengkap",
      nickname: "Nama panggilan",
      nicknameHint: "Kami harus memanggil Anda apa?",
      email: "Email",
      password: "Password",
      passwordHint: "Minimal 8 karakter.",
      confirmPassword: "Ulangi password",
      originCity: "Kota tempat tinggal",
      originCountry: "Negara",
      chooseCountry: "Pilih negara",
      salaryLabel: "Gaji bulanan saat ini",
      salaryHint: "Bisa diubah nanti di profil Anda.",
      salaryCurrency: "Mata uang",
      createAccount: "Buat akun",
      creatingAccount: "Membuat akun…",
      signIn: "Masuk",
      signingIn: "Sedang masuk…",
      haveAccount: "Sudah punya akun?",
      noAccount: "Baru di LifeCost?",
      forgotPassword: "Lupa password?",
      errRequired: "Kolom ini wajib diisi.",
      errEmail: "Masukkan alamat email yang valid.",
      errPasswordShort: "Gunakan minimal 8 karakter.",
      errPasswordMismatch: "Password tidak sama.",
      errSalary:
        "Tulis gaji sebagai angka biasa, misalnya 15000000 atau 4500.50.",
      checkEmailTitle: "Periksa email Anda",
      checkEmailBody:
        "Kami mengirim tautan verifikasi ke {email}. Buka tautannya untuk mengaktifkan akun, lalu masuk.",
      resendEmail: "Kirim ulang tautan",
      resending: "Mengirim…",
      resentOk:
        "Jika alamat itu bisa diverifikasi, tautan baru sedang dikirim.",
      devLinkLabel:
        "Mode pengembangan: email tidak dikirim. Buka tautannya di sini",
      emailNotVerified:
        "Verifikasi email Anda dulu. Periksa kotak masuk untuk tautannya.",
      verifyingTitle: "Memverifikasi email Anda…",
      verifySuccessTitle: "Email terverifikasi",
      verifySuccessBody: "Akun Anda aktif. Silakan masuk.",
      verifyFailedTitle: "Tautan ini tidak berfungsi",
      verifyFailedBody:
        "Tautan verifikasi tidak valid atau sudah kedaluwarsa. Masuk untuk meminta tautan baru.",
      goToLogin: "Ke halaman masuk",
      forgotTitle: "Lupa password?",
      forgotSubtitle:
        "Masukkan email Anda dan kami kirim tautan untuk memilih password baru.",
      sendResetLink: "Kirim tautan reset",
      sending: "Mengirim…",
      forgotSentTitle: "Periksa email Anda",
      forgotSentBody:
        "Jika ada akun untuk {email}, tautan reset sedang dikirim. Tautan hanya berlaku sekali dan kedaluwarsa dalam 1 jam.",
      resetTitle: "Pilih password baru",
      resetSubtitle: "Pakai password yang belum Anda gunakan di tempat lain.",
      newPassword: "Password baru",
      resetPasswordButton: "Simpan password baru",
      resetting: "Menyimpan…",
      resetSuccessTitle: "Password diperbarui",
      resetSuccessBody:
        "Anda sudah dikeluarkan dari semua perangkat. Masuk dengan password baru.",
      resetInvalidTitle: "Tautan ini tidak berfungsi",
      resetInvalidBody:
        "Tautan reset tidak valid, sudah dipakai, atau sudah kedaluwarsa.",
      backToLogin: "Kembali ke halaman masuk",
      requestNewResetLink: "Minta tautan baru",
      tooManyRequests:
        "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.",
      genericError: "Terjadi kesalahan. Silakan coba lagi.",
      invalidCredentials: "Email atau password salah.",
      deliveryFailed:
        "Kami tidak bisa mengirim email. Silakan coba lagi sebentar lagi.",
    },
    notFound: {
      title: "Halaman tidak ditemukan.",
      body: "Rute ini tidak tersedia.",
      backToExplore: "Kembali ke Jelajahi",
    },
    cityPage: {
      backToExplore: "← Semua kota",
      monthlyEstimate: "Estimasi bulanan",
      annualEstimate: "Estimasi tahunan",
      perAdult: "per orang dewasa",
      breakdown: "Rincian per kategori",
      measurementLabel: "Apa yang termasuk",
      disclaimer:
        "Semua angka adalah estimasi editorial yang dikalibrasi dari referensi publik. Bukan harga pasar tercatat, bukan kutipan resmi, dan bukan nasihat keuangan.",
      sourceNote:
        "Kurs: ECB via Frankfurter, 3 Des 2026. Referensi lengkap di halaman Data.",
      simulateBtn: "Kalkulator",
      compareBtn: "Bandingkan kota",
    },
    categories: {
      HOUSING: "Hunian (1 Kamar)",
      FOOD: "Pangan",
      TRANSPORT: "Transportasi",
      HEALTHCARE: "Kesehatan",
      UTILITIES: "Utilitas",
      EDUCATION: "Pendidikan",
      ENTERTAINMENT: "Hiburan",
    },
  },
};

interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  t: TranslationDictionary;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readInitialLanguage(): Language {
  if (typeof window === "undefined") return "en";
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "id" || stored === "en") return stored;
  } catch {
    // Ignore storage access errors
  }
  return "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(readInitialLanguage);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      t: dictionaries[lang],
    }),
    [lang, setLang],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useI18n(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: "en",
      setLang: () => {},
      t: dictionaries.en,
    };
  }
  return ctx;
}
