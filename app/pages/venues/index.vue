<template>
  <div class="min-h-screen bg-slate-50 text-slate-800 font-['Noto_Sans_Ethiopic',sans-serif]">
    <!-- ═══════════════════════════════════════════════════
         HERO — BALANCED LEFT CONTENT + RIGHT SEARCH CARD
    ═══════════════════════════════════════════════════ -->
    <section
      class="hero-section relative overflow-hidden bg-gradient-to-br from-emerald-950 via-green-900 to-teal-950"
    >
      <!-- Background Image -->
      <img
        :src="heroBg"
        alt="Sports field"
        class="hero-bg-image absolute inset-0 h-full w-full object-cover"
        loading="eager"
        decoding="async"
        @error="onHeroError"
      />

      <!-- Clean readability overlay -->
      <div
        class="absolute inset-0 bg-gradient-to-r from-[#03160f]/95 via-[#052418]/88 via-55% to-[#041911]/60"
      />

      <!-- Soft decorative blobs -->
      <div class="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          class="absolute -right-40 -top-40 h-[30rem] w-[30rem] rounded-full bg-emerald-400/20 blur-3xl"
        />
        <div
          class="absolute -bottom-40 -left-40 h-[30rem] w-[30rem] rounded-full bg-teal-500/20 blur-3xl"
        />
        <div
          class="absolute right-[15%] top-[20%] h-40 w-40 rounded-full bg-lime-400/10 blur-3xl"
        />
      </div>

      <!-- Content -->
      <div
        class="relative mx-auto max-w-7xl px-4 pb-16 pt-28 sm:px-6 sm:pt-32 lg:px-8 lg:pb-24 lg:pt-36"
      >
        <div class="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <!-- LEFT — TEXT -->
          <div class="relative z-10 lg:col-span-7">
            <!-- Badge -->
            <div
              class="inline-flex items-center gap-2.5 rounded-full border border-emerald-300/30 bg-emerald-400/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-300 shadow-lg shadow-emerald-950/20 backdrop-blur-md"
            >
              <span
                class="h-2 w-2 animate-pulse rounded-full bg-lime-400 shadow-[0_0_12px_rgba(163,230,53,0.9)]"
              />
              <span>CombolojoSPORT Venues</span>
            </div>

            <!-- Heading -->
            <h1
              class="mt-6 text-4xl font-black leading-[1.06] tracking-tight text-white drop-shadow-2xl sm:text-5xl lg:text-6xl"
            >
              Find the perfect
              <span
                class="mt-1 block bg-gradient-to-r from-emerald-300 via-lime-300 to-teal-300 bg-clip-text text-transparent"
              >
                place to play.
              </span>
            </h1>

            <!-- Description -->
            <p
              class="mt-5 max-w-xl text-base leading-8 text-emerald-100/90 sm:text-lg"
            >
              Discover sports venues, compare locations and find the right place
              for your next game.
            </p>

            <!-- Trust badges -->
            <div
              class="mt-6 flex flex-wrap items-center gap-3 text-xs font-semibold text-emerald-100 sm:text-sm"
            >
              <span class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-1.5 backdrop-blur-sm">
                <Icon name="lucide:check-circle-2" class="h-4 w-4 text-lime-400" />
                Verified venues
              </span>
              <span class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-1.5 backdrop-blur-sm">
                <Icon name="lucide:check-circle-2" class="h-4 w-4 text-lime-400" />
                Easy booking
              </span>
              <span class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-1.5 backdrop-blur-sm">
                <Icon name="lucide:check-circle-2" class="h-4 w-4 text-lime-400" />
                Secure payment
              </span>
            </div>

            <!-- Quick stats -->
            <div class="mt-8 grid max-w-md grid-cols-3 gap-3.5">
              <div
                class="rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 shadow-xl shadow-emerald-950/20 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:bg-white/15"
              >
                <div class="text-2xl font-black text-white">
                  {{ venuesList.length }}+
                </div>
                <div class="mt-0.5 text-xs font-medium text-emerald-200/85">
                  Venues
                </div>
              </div>

              <div
                class="rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 shadow-xl shadow-emerald-950/20 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:bg-white/15"
              >
                <div class="text-2xl font-black text-white">
                  {{ cities.length }}+
                </div>
                <div class="mt-0.5 text-xs font-medium text-emerald-200/85">
                  Cities
                </div>
              </div>

              <div
                class="rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 shadow-xl shadow-emerald-950/20 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:bg-white/15"
              >
                <div class="text-2xl font-black text-white">
                  {{ sports.length }}+
                </div>
                <div class="mt-0.5 text-xs font-medium text-emerald-200/85">
                  Sports
                </div>
              </div>
            </div>
          </div>

          <!-- RIGHT — SEARCH CARD -->
          <div
            class="relative z-10 flex items-center justify-center lg:col-span-5 lg:justify-end"
          >
            <!-- Outer glass frame -->
            <div
              class="relative w-full max-w-lg rounded-[2rem] border border-white/25 bg-white/10 p-2 shadow-[0_30px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl"
            >
              <!-- Inner card -->
              <div
                class="rounded-[1.5rem] bg-white p-6 shadow-2xl sm:p-7"
              >
                <!-- Card header -->
                <div class="flex items-center gap-3.5">
                  <div
                    class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#16A34A] to-[#059669] text-white shadow-lg shadow-emerald-600/25"
                  >
                    <Icon name="lucide:search" class="h-5 w-5" />
                  </div>

                  <div>
                    <p
                      class="text-xs font-bold uppercase tracking-wider text-[#16A34A]"
                    >
                      Quick Search
                    </p>
                    <h2 class="text-xl font-black text-slate-900">
                      Find a venue
                    </h2>
                  </div>
                </div>

                <p class="mt-3 text-sm text-slate-500">
                  Search by venue, city, sub city or sport.
                </p>

                <!-- Search -->
                <div class="relative mt-5">
                  <Icon
                    name="lucide:search"
                    class="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    v-model="searchQuery"
                    type="text"
                    placeholder="Search venue, city, sub city..."
                    class="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-4 text-sm font-medium text-slate-800 outline-none transition focus:border-[#16A34A] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  />
                </div>

                <!-- City + Sport -->
                <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <select
                    v-model="selectedCity"
                    @change="selectedSubCity = ''"
                    class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3.5 text-sm font-semibold text-slate-700 outline-none transition focus:border-[#16A34A] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  >
                    <option value="">All Cities</option>
                    <option
                      v-for="city in cities"
                      :key="city"
                      :value="city"
                    >
                      {{ city }}
                    </option>
                  </select>

                  <select
                    v-model="selectedSport"
                    class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3.5 text-sm font-semibold text-slate-700 outline-none transition focus:border-[#16A34A] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  >
                    <option value="">All Sports</option>
                    <option
                      v-for="sport in sports"
                      :key="sport"
                      :value="sport"
                    >
                      {{ sport }}
                    </option>
                  </select>
                </div>

                <!-- Addis Sub City -->
                <div
                  v-if="normalize(selectedCity) === 'addis ababa'"
                  class="mt-3"
                >
                  <select
                    v-model="selectedSubCity"
                    class="w-full rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3.5 text-sm font-semibold text-emerald-800 outline-none transition focus:border-[#16A34A] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  >
                    <option value="">All Sub Cities</option>
                    <option
                      v-for="subCity in subCities"
                      :key="subCity"
                      :value="subCity"
                    >
                      {{ subCity }}
                    </option>
                  </select>
                </div>

                <!-- Search Button -->
                <button
                  type="button"
                  class="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#16A34A] to-[#059669] px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition-all duration-300 hover:-translate-y-0.5 hover:from-[#15803D] hover:to-[#047857] hover:shadow-xl active:translate-y-0"
                  @click="scrollToVenues"
                >
                  <Icon name="lucide:search" class="h-4 w-4" />
                  <span>Find Venues</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══════════════════════════════════════════════════
         QUICK SPORT FILTERS
    ═══════════════════════════════════════════════════ -->
    <section class="border-b border-slate-200 bg-white">
      <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div
          class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
        >
          <div class="shrink-0">
            <p
              class="text-xs font-bold uppercase tracking-[0.16em] text-[#16A34A]"
            >
              Browse by sport
            </p>
            <h2 class="mt-0.5 text-lg font-black text-slate-900">
              What do you want to play?
            </h2>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="whitespace-nowrap rounded-full border px-4 py-2 text-xs font-bold transition"
              :class="
                !activeSport && !selectedSport
                  ? 'border-[#16A34A] bg-[#16A34A] text-white shadow-md shadow-emerald-600/20'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-[#15803D]'
              "
              @click="clearSportFilter"
            >
              All Sports
            </button>

            <button
              v-for="sport in sports"
              :key="sport"
              type="button"
              class="whitespace-nowrap rounded-full border px-4 py-2 text-xs font-bold transition"
              :class="
                (activeSport === sport || selectedSport === sport)
                  ? 'border-[#16A34A] bg-[#16A34A] text-white shadow-md shadow-emerald-600/20'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-[#15803D]'
              "
              @click="selectSport(sport)"
            >
              {{ sport }}
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══════════════════════════════════════════════════
         VENUES
    ═══════════════════════════════════════════════════ -->
    <section
      id="all-venues"
      class="px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
    >
      <div class="mx-auto max-w-7xl">
        <!-- Heading -->
        <div
          class="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <p
              class="text-xs font-bold uppercase tracking-[0.18em] text-[#16A34A]"
            >
              Discover
            </p>
            <h2
              class="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl"
            >
              All Sports Venues
            </h2>
            <p class="mt-2 text-sm text-slate-500">
              Find a place that fits your next game.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <span
              class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-[#15803D]"
            >
              <Icon name="lucide:map-pin" class="h-3.5 w-3.5" />
              {{ filteredVenues.length }} venues found
            </span>

            <button
              v-if="
                searchQuery ||
                selectedCity ||
                selectedSubCity ||
                selectedSport ||
                activeSport
              "
              type="button"
              class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:border-emerald-300 hover:text-[#16A34A]"
              @click="clearFilters"
            >
              <Icon name="lucide:x" class="h-3.5 w-3.5" />
              Clear Filters
            </button>
          </div>
        </div>

        <!-- Filter chips -->
        <div
          v-if="
            selectedCity ||
            selectedSubCity ||
            selectedSport ||
            activeSport
          "
          class="mt-6 flex flex-wrap gap-2"
        >
          <span
            v-if="selectedCity"
            class="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white"
          >
            City: {{ selectedCity }}
          </span>

          <span
            v-if="selectedSubCity"
            class="inline-flex items-center gap-1.5 rounded-full bg-[#16A34A] px-3.5 py-1.5 text-xs font-bold text-white"
          >
            Sub City: {{ selectedSubCity }}
          </span>

          <span
            v-if="selectedSport || activeSport"
            class="inline-flex items-center gap-1.5 rounded-full bg-emerald-900 px-3.5 py-1.5 text-xs font-bold text-lime-300"
          >
            Sport: {{ selectedSport || activeSport }}
          </span>
        </div>

        <!-- Loading -->
        <div
          v-if="pending"
          class="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3"
        >
          <div
            v-for="n in 6"
            :key="n"
            class="animate-pulse overflow-hidden rounded-3xl border border-slate-200 bg-white"
          >
            <div
              class="h-56 bg-gradient-to-br from-slate-200 to-slate-300"
            />
            <div class="p-6">
              <div class="h-5 w-2/3 rounded bg-slate-200" />
              <div class="mt-3 h-4 w-1/2 rounded bg-slate-200" />
              <div class="mt-5 h-12 w-full rounded-xl bg-slate-200" />
            </div>
          </div>
        </div>

        <!-- Error -->
        <div
          v-else-if="error"
          class="mt-10 rounded-3xl border border-rose-200 bg-rose-50 px-6 py-16 text-center"
        >
          <div
            class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-rose-500 shadow-sm"
          >
            <Icon name="lucide:alert-triangle" class="h-7 w-7" />
          </div>

          <h3 class="mt-5 text-lg font-black text-rose-700">
            Unable to load venues
          </h3>

          <p class="mt-2 text-sm text-rose-500">
            Please check your backend connection and try again.
          </p>

          <button
            type="button"
            class="mt-6 rounded-full bg-rose-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-rose-500"
            @click="refresh"
          >
            Try Again
          </button>
        </div>

        <!-- Empty -->
        <div
          v-else-if="filteredVenues.length === 0"
          class="mt-10 rounded-3xl border border-slate-200 bg-white px-6 py-20 text-center shadow-sm"
        >
          <div
            class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-[#16A34A]"
          >
            <Icon name="lucide:search-x" class="h-7 w-7" />
          </div>

          <h3 class="mt-5 text-xl font-black text-slate-900">
            No venues found
          </h3>

          <p class="mt-2 text-sm text-slate-500">
            Try another city, sub city, sport or search keyword.
          </p>

          <button
            type="button"
            class="mt-6 rounded-full bg-slate-900 px-6 py-3 text-sm font-bold text-white transition hover:bg-[#16A34A]"
            @click="clearFilters"
          >
            Show All Venues
          </button>
        </div>

        <!-- Venue Grid -->
        <div
          v-else
          class="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3"
        >
          <article
            v-for="venue in filteredVenues"
            :key="venue.id"
            class="public-module-card group relative flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-emerald-300 hover:shadow-xl hover:shadow-emerald-950/10"
          >
            <!-- Image -->
            <div class="relative h-56 shrink-0 overflow-hidden bg-slate-100">
              <img
                :src="getVenueImage(venue)"
                :alt="venue.name"
                loading="lazy"
                decoding="async"
                class="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                @error="handleImageError"
              />

              <div
                class="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent"
              />

              <!-- Sport Type Badges -->
              <div
                class="absolute left-4 top-4 flex flex-wrap gap-1.5"
              >
                <span
                  v-for="sport in getVenueSports(venue).slice(0, 3)"
                  :key="sport"
                  class="rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-800 shadow-sm backdrop-blur"
                >
                  {{ sport }}
                </span>
              </div>

              <!-- Rating -->
              <div
                class="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-black text-amber-600 shadow-sm backdrop-blur"
              >
                <Icon name="lucide:star" class="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                <span>{{ venue.rating || '4.8' }}</span>
              </div>
            </div>

            <!-- Content (Aligned flex-1 column) -->
            <div class="flex flex-1 flex-col justify-between p-5 sm:p-6">
              <div>
                <!-- Venue Name & Location -->
                <h3
                  class="line-clamp-1 text-lg font-black text-slate-900 transition group-hover:text-[#16A34A]"
                >
                  {{ venue.name }}
                </h3>

                <p class="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Icon name="lucide:map-pin" class="h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                  <span class="line-clamp-1">{{ getVenueLocation(venue) }}</span>
                </p>

                <!-- Sport Type Row -->
                <div class="mt-3.5 flex flex-wrap items-center gap-1.5">
                  <span
                    v-for="sport in getVenueSports(venue).slice(0, 3)"
                    :key="`tag-${sport}`"
                    class="rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-0.5 text-[11px] font-bold text-slate-700"
                  >
                    {{ sport }}
                  </span>
                </div>
              </div>

              <!-- Footer Block (Always bottom-aligned) -->
              <div class="mt-5">
                <!-- Price per Hour & Availability Status -->
                <div
                  class="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/90 p-3.5"
                >
                  <div>
                    <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Price per Hour
                    </div>
                    <div class="mt-0.5 flex items-baseline">
                      <span class="text-xl font-black text-slate-900">
                        {{ getVenuePrice(venue) }}
                      </span>
                      <span class="ml-1 text-xs font-bold text-[#16A34A]">
                        ETB
                      </span>
                      <span class="ml-1 text-[11px] text-slate-400">
                        / hour
                      </span>
                    </div>
                  </div>

                  <div
                    class="rounded-xl px-3 py-1.5 text-center ring-1"
                    :class="
                      getAvailability(venue).available
                        ? 'bg-emerald-50 ring-emerald-200/80'
                        : 'bg-rose-50 ring-rose-200/80'
                    "
                  >
                    <div
                      class="text-[9px] font-bold uppercase tracking-wider"
                      :class="getAvailability(venue).available ? 'text-emerald-600' : 'text-rose-600'"
                    >
                      Availability
                    </div>
                    <div
                      class="mt-0.5 flex items-center justify-center gap-1.5 text-xs font-black"
                      :class="getAvailability(venue).available ? 'text-emerald-700' : 'text-rose-700'"
                    >
                      <span
                        class="h-1.5 w-1.5 rounded-full"
                        :class="
                          getAvailability(venue).available
                            ? 'animate-pulse bg-emerald-500'
                            : 'bg-rose-500'
                        "
                      />
                      {{ getAvailability(venue).label }}
                    </div>
                  </div>
                </div>

                <!-- Actions -->
                <div class="mt-4 flex items-center gap-2.5">
                  <NuxtLink
                    :to="`/venues/${venue.id}`"
                    class="group/btn flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-bold text-white transition-all hover:bg-gradient-to-r hover:from-[#16A34A] hover:to-[#059669] hover:shadow-lg hover:shadow-emerald-600/20"
                  >
                    <span>View Details</span>
                    <Icon
                      name="lucide:arrow-right"
                      class="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-1"
                    />
                  </NuxtLink>

                  <NuxtLink
                    :to="`/venues/${venue.id}?book=1`"
                    class="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-[#15803D] transition hover:bg-[#16A34A] hover:text-white"
                    title="Book this venue on ComboLojo Sport"
                  >
                    <Icon name="lucide:calendar-check" class="h-3.5 w-3.5" />
                    <span>Book</span>
                  </NuxtLink>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- ═══════════════════════════════════════════════════
         HOW IT WORKS
    ═══════════════════════════════════════════════════ -->
    <section
      class="border-y border-slate-200 bg-white px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
    >
      <div class="mx-auto max-w-7xl">
        <div class="mx-auto max-w-2xl text-center">
          <p
            class="text-xs font-bold uppercase tracking-[0.18em] text-[#16A34A]"
          >
            Simple Booking
          </p>
          <h2
            class="mt-2 text-3xl font-black text-slate-900 sm:text-4xl"
          >
            From search to game in simple steps
          </h2>
          <p class="mt-3 text-sm leading-7 text-slate-500">
            Find a venue, choose your preferred time and get ready to play.
          </p>
        </div>

        <div
          class="relative mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4"
        >
          <div
            v-for="step in steps"
            :key="step.number"
            class="public-module-card group relative overflow-hidden rounded-3xl border border-slate-200/90 bg-slate-50/70 p-7 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-emerald-300 hover:bg-white hover:shadow-xl"
          >
            <div
              class="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-emerald-100 to-lime-100 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />

            <div class="relative flex items-center justify-between">
              <div
                class="flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-br from-[#16A34A] to-[#059669] text-white shadow-lg shadow-emerald-600/25 transition group-hover:scale-110"
              >
                <Icon :name="getStepIcon(step.number)" class="h-6 w-6" />
              </div>

              <span
                class="text-4xl font-black text-slate-200 transition group-hover:text-emerald-200"
              >
                {{ step.number }}
              </span>
            </div>

            <h3 class="relative mt-6 text-xl font-black text-slate-900">
              {{ step.title }}
            </h3>

            <p class="relative mt-2.5 text-sm leading-6 text-slate-500">
              {{ step.desc }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══════════════════════════════════════════════════
         WHY COMBOLOJO (BALANCED CENTERED BANNER)
    ═══════════════════════════════════════════════════ -->
    <section
      class="bg-slate-50 px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
    >
      <div class="mx-auto max-w-5xl">
        <div
          class="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#062116] via-[#064E3B] to-[#04140d] px-6 py-14 text-center text-white shadow-2xl shadow-emerald-950/15 sm:px-12"
        >
          <div class="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl" />
          <div class="pointer-events-none absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-lime-400/15 blur-3xl" />

          <div class="relative z-10 mx-auto max-w-2xl">
            <p
              class="text-xs font-bold uppercase tracking-[0.18em] text-lime-300"
            >
              Why CombolojoSPORT
            </p>

            <h2
              class="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl"
            >
              Built for sports lovers and venue owners
            </h2>

            <p
              class="mt-4 text-sm leading-7 text-emerald-100/90 sm:text-base"
            >
              We connect sports fans with quality sports venues across Ethiopia.
            </p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'

/* =========================================================
   HERO IMAGE
========================================================= */
import heroBg from '~/assets/images/images.jpg'

/* =========================================================
   SEO
========================================================= */
useHead({
  title: 'Venues - CombolojoSPORT',
  meta: [
    {
      name: 'description',
      content:
        'Discover and book football, basketball, volleyball and other sports venues across Ethiopia.',
    },
  ],
})

/* =========================================================
   API CONFIG
========================================================= */
const config = useRuntimeConfig()

const API_BASE = computed(
  () => config.public.apiBase || 'http://127.0.0.1:8000/api'
)

/* =========================================================
   FILTER STATE
========================================================= */
const searchQuery = ref('')
const selectedCity = ref('')
const selectedSubCity = ref('')
const selectedSport = ref('')
const activeSport = ref('')

/* =========================================================
   PLACEHOLDER IMAGE
========================================================= */
const placeholderSvg =
  'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 400 300%22%3E%3Crect fill=%22%23e2e8f0%22 width=%22400%22 height=%22300%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 font-size=%2224%22 fill=%22%2394a3b8%22 text-anchor=%22middle%22 dominant-baseline=%22middle%22%3EVenue%3C/text%3E%3C/svg%3E'

/* =========================================================
   FETCH VENUES
========================================================= */
const {
  data: rawResponse,
  pending,
  error,
  refresh,
} = await useAsyncData(
  'combolojo-venues',
  () => $fetch(`${API_BASE.value}/venues`),
  {
    lazy: true,
    getCachedData: (key) => {
      const cached = useNuxtData(key).data.value
      if (cached) {
        return cached
      }
      return undefined
    },
    default: () => null,
  }
)

/* =========================================================
   VENUES LIST
========================================================= */
const venuesList = computed<any[]>(() => {
  if (!rawResponse.value) {
    return []
  }

  let venues: any[] = []

  if (Array.isArray(rawResponse.value)) {
    venues = rawResponse.value
  } else {
    const response = rawResponse.value as any

    if (Array.isArray(response.data)) {
      venues = response.data
    } else if (Array.isArray(response.venues)) {
      venues = response.venues
    } else if (Array.isArray(response.data?.data)) {
      venues = response.data.data
    }
  }

  return venues.filter(isApprovedVenue)
})

function isApprovedVenue(venue: any): boolean {
  const status = String(venue.status || '').toLowerCase()

  if (status === 'pending' || status === 'rejected' || status === 'declined') {
    return false
  }

  if (status === 'approved' || status === 'active') {
    return true
  }

  return venue.is_active === true || venue.is_active === 1 || venue.is_active === '1'
}

/* =========================================================
   HERO ERROR
========================================================= */
function onHeroError(event: Event) {
  const target = event.target as HTMLImageElement
  if (target) {
    target.style.opacity = '0'
  }
}

/* =========================================================
   FORMAT SPORTS
========================================================= */
function formatSportArray(data: any): string[] {
  if (!data) {
    return []
  }

  if (Array.isArray(data)) {
    return data
      .filter(Boolean)
      .map((item) => String(item).trim())
  }

  try {
    const parsed = JSON.parse(data)

    if (Array.isArray(parsed)) {
      return parsed
        .filter(Boolean)
        .map((item) => String(item).trim())
    }

    return parsed
      ? [String(parsed).trim()]
      : []
  } catch {
    return String(data)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  }
}

/* =========================================================
   SUB CITY
========================================================= */
function getVenueSubCity(venue: any): string {
  return (
    venue.sub_city ||
    venue.subcity ||
    venue.sub_city_name ||
    venue.subCity ||
    venue.subCityName ||
    ''
  )
}

function getVenueLocation(venue: any): string {
  const parts: string[] = []
  const seen = new Set<string>()

  for (const raw of [venue?.location, getVenueSubCity(venue), venue?.city]) {
    const val = String(raw || '').trim()
    const key = normalize(val)
    if (val && !seen.has(key)) {
      seen.add(key)
      parts.push(val)
    }
  }

  return parts.length > 0 ? parts.join(' • ') : 'Addis Ababa'
}

function getVenueSports(venue: any): string[] {
  const sports = formatSportArray(
    venue?.sport_types || venue?.sport_type || venue?.sport
  )
  return sports.length > 0 ? sports : ['Sports']
}

function getVenuePrice(venue: any): string {
  const raw = venue?.price_per_hour ?? venue?.price ?? venue?.hourly_rate
  if (raw === null || raw === undefined || raw === '') return '—'
  const num = Number(raw)
  return Number.isFinite(num) ? num.toLocaleString() : String(raw)
}

function getAvailability(venue: any): { label: string; available: boolean } {
  const rawStatus = normalize(
    venue?.availability_status ?? venue?.status ?? ''
  )

  if (
    venue?.is_available === false ||
    venue?.available === false ||
    venue?.is_active === false ||
    ['unavailable', 'booked', 'closed', 'inactive', 'maintenance'].includes(rawStatus)
  ) {
    if (rawStatus === 'booked') return { label: 'Booked', available: false }
    if (rawStatus === 'maintenance') return { label: 'Maintenance', available: false }
    return { label: 'Unavailable', available: false }
  }

  return { label: 'Available', available: true }
}

/* =========================================================
   NORMALIZE
========================================================= */
function normalize(value: any): string {
  return String(value || '')
    .trim()
    .toLowerCase()
}

/* =========================================================
   VENUE IMAGE
========================================================= */
function getVenueImage(venue: any) {
  if (!venue) {
    return placeholderSvg
  }

  const image =
    venue.image_full_url ||
    venue.image_url ||
    venue.image

  if (!image) {
    return placeholderSvg
  }

  if (
    image.startsWith('http') ||
    image.startsWith('data:')
  ) {
    return image
  }

  const origin = API_BASE.value.replace(
    /\/api\/?$/,
    ''
  )

  return `${origin}/storage/${image.replace(/^\//, '')}`
}

/* =========================================================
   IMAGE ERROR
========================================================= */
function handleImageError(event: Event) {
  const target = event.target as HTMLImageElement
  if (target) {
    target.src = placeholderSvg
  }
}

/* =========================================================
   ETHIOPIAN CITIES
========================================================= */
const ethiopianCities = [
  'Addis Ababa',
  'Adama',
  'Agaro',
  'Ambo',
  'Arba Minch',
  'Asella',
  'Assosa',
  'Awash',
  'Axum',
  'Bahir Dar',
  'Bale Robe',
  'Batu',
  'Bedele',
  'Bishoftu',
  'Boditi',
  'Bonga',
  'Burayu',
  'Chiro',
  'Dabat',
  'Debre Berhan',
  'Debre Markos',
  'Debre Tabor',
  'Dembi Dolo',
  'Dessie',
  'Dilla',
  'Dire Dawa',
  'Gambela',
  'Gimbi',
  'Goba',
  'Gode',
  'Gondar',
  'Haramaya',
  'Harar',
  'Hawassa',
  'Hosaena',
  'Jijiga',
  'Jimma',
  'Kombolcha',
  'Mekelle',
  'Meki',
  'Mettu',
  'Mizan Teferi',
  'Mojo',
  'Negele Borana',
  'Nekemte',
  'Shashamane',
  'Shire',
  'Wolaita Sodo',
  'Woldia',
  'Yirgalem',
]

/* =========================================================
   CITIES
========================================================= */
const cities = computed(() => {
  const cityNames = new Map<string, string>()

  ;[
    ...ethiopianCities,
    ...venuesList.value.map(
      (venue: any) => venue.city
    ),
  ]
    .filter(Boolean)
    .forEach((city) => {
      const name = String(city).trim()
      const key = normalize(name)
      if (key) {
        cityNames.set(key, name)
      }
    })

  return Array.from(cityNames.values()).sort(
    (a, b) => a.localeCompare(b)
  )
})

/* =========================================================
   ADDIS ABABA SUB CITIES
========================================================= */
const addisSubCities = [
  'Addis Ketema',
  'Akaki Kality',
  'Arada',
  'Bole',
  'Gullele',
  'Kirkos',
  'Kolfe Keranio',
  'Lideta',
  'Nifas Silk-Lafto',
  'Yeka',
]

const subCities = computed(() => {
  if (
    normalize(selectedCity.value) !==
    'addis ababa'
  ) {
    return []
  }

  const fromApi = new Set<string>()

  venuesList.value.forEach((venue: any) => {
    if (
      normalize(venue.city) ===
        'addis ababa' &&
      getVenueSubCity(venue)
    ) {
      fromApi.add(
        getVenueSubCity(venue).trim()
      )
    }
  })

  return fromApi.size > 0
    ? Array.from(fromApi).sort()
    : addisSubCities
})

/* =========================================================
   SPORTS
========================================================= */
const sports = computed(() => {
  const set = new Set<string>()

  venuesList.value.forEach((venue: any) => {
    const list = formatSportArray(
      venue.sport_types ||
      venue.sport_type
    )

    list.forEach((sport) => {
      if (sport) {
        set.add(sport)
      }
    })
  })

  return Array.from(set).sort()
})

/* =========================================================
   FILTERED VENUES
========================================================= */
const filteredVenues = computed(() => {
  return venuesList.value.filter(
    (venue: any) => {
      const query = normalize(
        searchQuery.value
      )

      const venueSports =
        formatSportArray(
          venue.sport_types ||
          venue.sport_type
        )

      const matchesSearch =
        !query ||
        normalize(venue.name).includes(
          query
        ) ||
        normalize(
          venue.location
        ).includes(query) ||
        normalize(venue.city).includes(
          query
        ) ||
        normalize(
          getVenueSubCity(venue)
        ).includes(query) ||
        venueSports.some((sport) =>
          normalize(sport).includes(query)
        )

      const matchesCity =
        !selectedCity.value ||
        normalize(venue.city) ===
          normalize(selectedCity.value)

      const matchesSubCity =
        !selectedSubCity.value ||
        normalize(
          getVenueSubCity(venue)
        ) ===
          normalize(
            selectedSubCity.value
          )

      const matchesSport =
        !selectedSport.value ||
        venueSports.some(
          (sport) =>
            normalize(sport) ===
            normalize(
              selectedSport.value
            )
        )

      const matchesQuickSport =
        !activeSport.value ||
        venueSports.some(
          (sport) =>
            normalize(sport) ===
            normalize(
              activeSport.value
            )
        )

      return (
        matchesSearch &&
        matchesCity &&
        matchesSubCity &&
        matchesSport &&
        matchesQuickSport
      )
    }
  )
})

/* =========================================================
   FILTER FUNCTIONS
========================================================= */
function selectSport(sport: string) {
  if (activeSport.value === sport) {
    activeSport.value = ''
    selectedSport.value = ''
  } else {
    activeSport.value = sport
    selectedSport.value = sport
  }

  scrollToVenues()
}

function clearSportFilter() {
  activeSport.value = ''
  selectedSport.value = ''
}

function clearFilters() {
  searchQuery.value = ''
  selectedCity.value = ''
  selectedSubCity.value = ''
  selectedSport.value = ''
  activeSport.value = ''
}

/* =========================================================
   SCROLL
========================================================= */
function scrollToVenues() {
  document
    .getElementById('all-venues')
    ?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
}

/* =========================================================
   HOW IT WORKS
========================================================= */
const steps = [
  {
    number: '01',
    title: 'Search',
    desc: 'Search for venues by sport, city or location.',
    icon: '🔍',
  },
  {
    number: '02',
    title: 'Discover',
    desc: 'Compare venues, locations, sports and prices.',
    icon: '🎯',
  },
  {
    number: '03',
    title: 'Reserve',
    desc: 'Open the venue and choose an available booking slot.',
    icon: '📅',
  },
  {
    number: '04',
    title: 'Play',
    desc: 'Complete your booking and enjoy your game.',
    icon: '⚽',
  },
]

function getStepIcon(stepNumber: string): string {
  switch (stepNumber) {
    case '01':
      return 'lucide:search'
    case '02':
      return 'lucide:compass'
    case '03':
      return 'lucide:calendar-check'
    default:
      return 'lucide:trophy'
  }
}
</script>

<style scoped>
/* =========================================================
   HERO IMAGE
========================================================= */
.hero-section {
  isolation: isolate;
}

.hero-bg-image {
  object-position: center right;
  transform: scale(1.015);
  filter: saturate(1.05) contrast(1.04);
  transition:
    transform 1.2s ease,
    opacity 0.4s ease;
}

@media (min-width: 1024px) {
  .hero-bg-image {
    object-position: 72% center;
  }
}

@media (min-width: 1280px) {
  .hero-bg-image {
    object-position: 78% center;
  }
}

@media (max-width: 767px) {
  .hero-bg-image {
    object-position: 65% center;
    transform: scale(1.08);
  }
}

/* =========================================================
   ACCESSIBILITY
========================================================= */
button,
a,
input,
select {
  -webkit-tap-highlight-color: transparent;
}

button:focus-visible,
a:focus-visible,
input:focus-visible,
select:focus-visible {
  outline: 3px solid rgba(22, 163, 74, 0.35);
  outline-offset: 2px;
}

/* =========================================================
   REDUCED MOTION
========================================================= */
@media (prefers-reduced-motion: reduce) {
  .hero-bg-image {
    transition: none;
    transform: none;
  }

  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
  }
}
</style>