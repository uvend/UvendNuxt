<template>
    <div class="flex h-screen">
        <aside 
            class="hidden md:block bg-gradient-to-b from-blue-600 to-blue-700 min-h-screen transition-all duration-300 ease-in-out flex-shrink-0 relative flex flex-col shadow-xl" 
            :class="(sidebarExpanded || (isHovered && !isPinned)) ? 'w-64' : 'w-20'"
            :style="{ backgroundColor: bgColor, color: fontColor }"
            @mouseenter="handleSidebarHover(true)"
            @mouseleave="handleSidebarHover(false)"
        >
            <!-- Logo Section -->
            <div class="flex items-center justify-between p-6 border-b border-blue-500/30">
                <div v-if="(sidebarExpanded || (isHovered && !isPinned))" class="flex items-center gap-4">
                    <!-- U-Vend Logo Text -->
                    <div class="flex items-center gap-3">
                        <h1 class="text-white font-bold text-xl leading-tight tracking-wide" style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
                            U-Vend
                        </h1>
                        <div class="text-orange-400 font-semibold text-xs leading-tight tracking-wider">
                            <div>PREPAID</div>
                            <div>UTILITIES</div>
                            <div>MANAGEMENT</div>
                        </div>
                    </div>
                </div>
                <div v-else class="flex flex-col items-center mx-auto">
                    <h1 class="text-white font-bold text-lg leading-tight tracking-wide" style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
                        U-Vend
                    </h1>
                </div>
                
                <!-- Pin/Unpin Button -->
                <!-- <div v-if="(sidebarExpanded || (isHovered && !isPinned))" class="flex items-center">
                    <button 
                        @click="togglePin"
                        class="text-blue-100 hover:text-white hover:bg-blue-500/50 p-2.5 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md"
                        :title="isPinned ? 'Unpin sidebar' : 'Pin sidebar'"
                    >
                        <Icon 
                            :name="isPinned ? 'lucide:pin' : 'lucide:pin-off'" 
                            class="h-4 w-4"
                        />
                    </button>
                </div> -->
            </div>
            
            <!-- Navigation Menu -->
            <nav class="flex-1 p-4 space-y-2">
                <!-- Dashboard -->
                <NuxtLink 
                    class="menu-item group flex items-center py-3 rounded-xl text-white hover:bg-white/10 hover:shadow-lg font-medium transition-all duration-200" 
                    :class="(sidebarExpanded || (isHovered && !isPinned)) ? 'justify-start px-4' : 'justify-center px-2'"
                    :to="`/my/${$route.params.customer_id}/dashboard`"
                >
                    <div class="flex items-center justify-center w-8 h-8 bg-white/10 rounded-lg group-hover:bg-white/20 transition-colors">
                        <Icon name="lucide:layout-dashboard" class="h-5 w-5"/>
                    </div>
                    <div v-if="(sidebarExpanded || (isHovered && !isPinned))" class="flex flex-col ml-3">
                        <span class="text-sm font-medium">Dashboard</span>
                        <span class="text-xs text-blue-200">Overview</span>
                    </div>
                </NuxtLink>
                
                <!-- Transactions -->
                <NuxtLink 
                    class="menu-item group flex items-center py-3 rounded-xl text-white hover:bg-white/10 hover:shadow-lg font-medium transition-all duration-200" 
                    :class="(sidebarExpanded || (isHovered && !isPinned)) ? 'justify-start px-4' : 'justify-center px-2'"
                    :to="`/my/${$route.params.customer_id}/transactions`"
                >
                    <div class="flex items-center justify-center w-8 h-8 bg-white/10 rounded-lg group-hover:bg-white/20 transition-colors">
                        <Icon name="lucide:receipt" class="h-5 w-5"/>
                    </div>
                    <div v-if="(sidebarExpanded || (isHovered && !isPinned))" class="flex flex-col ml-3">
                        <span class="text-sm font-medium">Transactions</span>
                        <span class="text-xs text-blue-200">Payment History</span>
                    </div>
                </NuxtLink>
                
                <!-- Meters -->
                <NuxtLink 
                    class="menu-item group flex items-center px-4 py-3 rounded-xl text-white hover:bg-white/10 hover:shadow-lg font-medium transition-all duration-200" 
                    :class="(sidebarExpanded || (isHovered && !isPinned)) ? 'justify-start' : 'justify-center'"
                    :to="`/my/${$route.params.customer_id}/meters`"
                >
                    <div class="flex items-center justify-center w-8 h-8 bg-white/10 rounded-lg group-hover:bg-white/20 transition-colors">
                        <Icon name="lucide:gauge" :class="(sidebarExpanded || (isHovered && !isPinned)) ? 'h-5 w-5' : 'h-5 w-5'"/>
                    </div>
                    <div v-if="(sidebarExpanded || (isHovered && !isPinned))" class="flex flex-col ml-3">
                        <span class="text-sm font-medium">Meters</span>
                        <span class="text-xs text-blue-200">Manage Devices</span>
                    </div>
                </NuxtLink>

                <!-- Complex groups -->
                <NuxtLink
                    class="menu-item group flex items-center px-4 py-3 rounded-xl text-white hover:bg-white/10 hover:shadow-lg font-medium transition-all duration-200"
                    :class="(sidebarExpanded || (isHovered && !isPinned)) ? 'justify-start' : 'justify-center'"
                    :to="`/my/${$route.params.customer_id}/complex-groups`"
                >
                    <div class="flex items-center justify-center w-8 h-8 bg-white/10 rounded-lg group-hover:bg-white/20 transition-colors">
                        <Icon name="lucide:layers" class="h-5 w-5"/>
                    </div>
                    <div v-if="(sidebarExpanded || (isHovered && !isPinned))" class="flex flex-col ml-3">
                        <span class="text-sm font-medium">Complex groups</span>
                        <span class="text-xs text-blue-200">Groups</span>
                    </div>
                </NuxtLink>
                
                <!-- Statement -->
                <NuxtLink 
                    class="menu-item group flex items-center py-3 rounded-xl text-white hover:bg-white/10 hover:shadow-lg font-medium transition-all duration-200" 
                    :class="(sidebarExpanded || (isHovered && !isPinned)) ? 'justify-start px-4' : 'justify-center px-2'"
                    :to="`/my/${$route.params.customer_id}/statement`"
                >
                    <div class="flex items-center justify-center w-8 h-8 bg-white/10 rounded-lg group-hover:bg-white/20 transition-colors">
                        <Icon name="lucide:bar-chart-3" class="h-5 w-5"/>
                    </div>
                    <div v-if="(sidebarExpanded || (isHovered && !isPinned))" class="flex flex-col ml-3">
                        <span class="text-sm font-medium">Statement</span>
                        <span class="text-xs text-blue-200">Reports & Analytics</span>
                    </div>
                </NuxtLink>

                <!-- Invoices -->
                <NuxtLink 
                    class="menu-item group flex items-center py-3 rounded-xl text-white hover:bg-white/10 hover:shadow-lg font-medium transition-all duration-200" 
                    :class="(sidebarExpanded || (isHovered && !isPinned)) ? 'justify-start px-4' : 'justify-center px-2'"
                    :to="`/my/${$route.params.customer_id}/invoices`"
                >
                    <div class="flex items-center justify-center w-8 h-8 bg-white/10 rounded-lg group-hover:bg-white/20 transition-colors">
                        <Icon name="lucide:file-text" class="h-5 w-5"/>
                    </div>
                    <div v-if="(sidebarExpanded || (isHovered && !isPinned))" class="flex flex-col ml-3">
                        <span class="text-sm font-medium">Invoices</span>
                        <span class="text-xs text-blue-200">VAT Invoices</span>
                    </div>
                </NuxtLink>
                
                <NuxtLink
                    class="menu-item group flex items-center py-3 rounded-xl text-white hover:bg-white/10 hover:shadow-lg font-medium transition-all duration-200"
                    :class="(sidebarExpanded || (isHovered && !isPinned)) ? 'justify-start px-4' : 'justify-center px-2'"
                    :to="`/my/${$route.params.customer_id}/complexes`"
                >
                    <div class="flex items-center justify-center w-8 h-8 bg-white/10 rounded-lg group-hover:bg-white/20 transition-colors">
                        <Icon name="lucide:building-2" class="h-5 w-5"/>
                    </div>
                    <div v-if="(sidebarExpanded || (isHovered && !isPinned))" class="flex flex-col ml-3">
                        <span class="text-sm font-medium">Complexes</span>
                        <span class="text-xs text-blue-200">Sites</span>
                    </div>
                </NuxtLink>

                <NuxtLink
                    class="menu-item group flex items-center py-3 rounded-xl text-white hover:bg-white/10 hover:shadow-lg font-medium transition-all duration-200"
                    :class="(sidebarExpanded || (isHovered && !isPinned)) ? 'justify-start px-4' : 'justify-center px-2'"
                    :to="`/my/${$route.params.customer_id}/installations`"
                >
                    <div class="flex items-center justify-center w-8 h-8 bg-white/10 rounded-lg group-hover:bg-white/20 transition-colors">
                        <Icon name="lucide:gauge" class="h-5 w-5"/>
                    </div>
                    <div v-if="(sidebarExpanded || (isHovered && !isPinned))" class="flex flex-col ml-3">
                        <span class="text-sm font-medium">Installations</span>
                        <span class="text-xs text-blue-200">Meters</span>
                    </div>
                </NuxtLink>

                <!-- Admin Navigation - Only show for admin users -->
                <div 
                    v-if="isAdmin"
                    class="menu-item group flex items-center py-3 rounded-xl text-white hover:bg-white/10 hover:shadow-lg font-medium transition-all duration-200 cursor-pointer" 
                    :class="(sidebarExpanded || (isHovered && !isPinned)) ? 'justify-start px-4' : 'justify-center px-2'"
                    @click="goToAdmin"
                >
                    <div class="flex items-center justify-center w-8 h-8 bg-white/10 rounded-lg group-hover:bg-white/20 transition-colors">
                        <Icon name="lucide:shield-check" class="h-5 w-5"/>
                    </div>
                    <div v-if="(sidebarExpanded || (isHovered && !isPinned))" class="flex flex-col ml-3">
                        <span class="text-sm font-medium">Admin</span>
                        <span class="text-xs text-blue-200">System Management</span>
                    </div>
                </div>
            </nav>
        </aside>
        <main class="flex-1 flex flex-col min-w-0 bg-gray-50">
            <header class="flex items-center justify-end px-6 lg:px-8 h-14 shrink-0 bg-white border-b border-gray-200">
                <DropdownMenu>
                    <DropdownMenuTrigger as-child>
                        <button
                            type="button"
                            class="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-700 ring-1 ring-gray-200 hover:bg-gray-200 transition-colors"
                            title="Account"
                        >
                            <Icon name="lucide:circle-user" class="h-6 w-6" />
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" class="w-48">
                        <DropdownMenuItem
                            v-if="isAdmin"
                            class="cursor-pointer gap-2"
                            @click="goToCustomerSelection"
                        >
                            <Icon name="lucide:user" class="h-4 w-4" />
                            Customer Portal
                        </DropdownMenuItem>
                        <DropdownMenuSeparator v-if="isAdmin" />
                        <DropdownMenuItem
                            class="cursor-pointer gap-2 text-red-600 focus:text-red-600"
                            @click="logout"
                        >
                            <Icon name="lucide:log-out" class="h-4 w-4" />
                            Logout
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </header>
            <div class="flex-1 overflow-auto">
                <slot />
            </div>
            <InactiveMetersPopupTrigger v-if="$route.params.customer_id" />
        </main>
        <a
            href="https://wa.me/27833147484"
            target="_blank"
            rel="noopener"
            title="Customer Support — WhatsApp"
            class="fixed bottom-6 right-6 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg hover:bg-[#1ebe5d] transition-colors"
        >
            <Icon name="lucide:message-circle" class="h-7 w-7" />
        </a>
    </div>
</template>
<script>
import InactiveMetersPopupTrigger from '~/components/my/InactiveMetersPopupTrigger.vue'
import {
    clearActAsCustomerPublicId,
    clearLastActAsCustomerPublicId,
    clearVendeaseAccessToken,
    getActAsCustomerPublicId,
    setLastActAsCustomerPublicId,
} from '~/services/auth/session'

export default{
    components: { InactiveMetersPopupTrigger },
    data(){
        return {
            sidebarExpanded: true,
            isPinned: true,
            isHovered: false
        }
    },
    methods:{
        toggleSidebar(){
            this.sidebarExpanded = !this.sidebarExpanded;
        },
        togglePin(){
            this.isPinned = !this.isPinned;
        },
        handleSidebarHover(hovered){
            console.log('Hover state:', hovered, 'Pinned:', this.isPinned);
            this.isHovered = hovered;
            if (!this.isPinned) {
                if (hovered) {
                    this.sidebarExpanded = true;
                } else {
                    this.sidebarExpanded = false;
                }
            }
            console.log('Sidebar expanded:', this.sidebarExpanded);
        },
        leavePortalClearActAs() {
            const currentActAs = getActAsCustomerPublicId()
            if (currentActAs) {
                setLastActAsCustomerPublicId(currentActAs)
            }
            // Leaving the portal must drop X-Act-As-Customer for subsequent vendease calls.
            clearActAsCustomerPublicId()
        },
        rememberCustomerAndLeavePortal() {
            const currentCustomerId = this.$route.params.customer_id;
            if (currentCustomerId) {
                localStorage.setItem('lastCustomerId', currentCustomerId);
            }
            this.leavePortalClearActAs()
        },
        goToAdmin() {
            this.rememberCustomerAndLeavePortal()
            this.$router.push('/admin/account');
        },
        goToCustomerSelection(){
            this.leavePortalClearActAs()
            this.$router.push('/')
        },
        logout() {
            // Clear customer data and navigate to login
            localStorage.removeItem('customer');
            localStorage.removeItem('lastCustomerId');
            clearVendeaseAccessToken()
            clearActAsCustomerPublicId()
            clearLastActAsCustomerPublicId()
            this.$router.push('/login');
        }
    },
    computed:{
        title(){
            const route = this.$route.path.split('/')
            if(route.at(-2) === 'meters'){
                return this.$store.pageTitle;
            }
            return route.at(-1)
        },
        bgColor(){
            return `#${APP_BG_2?.replace('#', '') || '1287c9'}`
        },
        fontColor(){
            return `#${APP_FONT_COLOR_2?.replace('#', '') || 'ffffff'}`
        },
        isAdmin(){
            if (process.client) {
                const customer = localStorage.getItem('customer')
                return customer === 'admin'
            }
            return false
        }
    },
    

}
</script>

<style scoped>
.title{
    text-transform: capitalize;
}

.menu-item{
    width: 100%;
    cursor: pointer;
    align-items: center;
    transition: all 0.2s ease;
    position: relative;
    overflow: hidden;
}

.menu-item::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    height: 100%;
    width: 0;
    background: linear-gradient(90deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%);
    transition: width 0.2s ease;
}

.menu-item:hover::before {
    width: 100%;
}

.menu-item:hover {
    transform: translateX(2px);
}

/* Active state for current page */
.menu-item.router-link-active {
    background: rgba(255, 255, 255, 0.15);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.menu-item.router-link-active::before {
    width: 100%;
}

/* Smooth transitions for sidebar expansion */
aside {
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
}

/* Custom scrollbar for nav if needed */
nav {
    scrollbar-width: thin;
    scrollbar-color: rgba(255, 255, 255, 0.3) transparent;
}

nav::-webkit-scrollbar {
    width: 4px;
}

nav::-webkit-scrollbar-track {
    background: transparent;
}

nav::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.3);
    border-radius: 2px;
}

nav::-webkit-scrollbar-thumb:hover {
    background: rgba(255, 255, 255, 0.5);
}
</style>