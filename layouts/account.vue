<template>
    <div class="grid-container">
        <aside class="flex flex-col sidebar hide-scrollbar justify-between" :style="{ backgroundColor: bgColor, color: fontColor }">
            <nav>
                <MyLogo />
                <!-- Back to Last Customer Button -->
                <div class="menu-item cursor-pointer" @click="goToLastCustomer">
                    <Icon name="lucide:arrow-left" class="mr-2 h-5 w-5" />
                    <p class="">Back to Customer</p>
                </div>
                <!-- Customer Selection Button -->
                <div class="menu-item cursor-pointer" @click="goToCustomerSelection">
                    <Icon name="lucide:users" class="mr-2 h-5 w-5" />
                    <p class="">Customer Selection</p>
                </div>
                <div class="menu-item flex items-center px-3 py-2 rounded-md text-white font-medium">
                    <Icon name="lucide:users-round" class="mr-2 h-5 w-5" />
                    <p class="">Customers</p>
                </div>
                <nav class="sub-group">
                    <NuxtLink to="/admin/customers" class="menu-item flex items-center px-3 py-2 rounded-md text-white hover:bg-blue-600 font-medium">
                        <Icon name="lucide:list" class="mr-2 h-5 w-5" />
                        <p class="">Customers</p>
                    </NuxtLink>
                </nav>
                <div class="menu-item">
                    <Icon name="lucide:shield" class="mr-2 h-5 w-5" />
                    <p class="">Accounts</p>
                </div>
                <nav class="sub-group">
                    <NuxtLink to="/admin/account/payments" class="menu-item flex items-center px-3 py-2 rounded-md text-white hover:bg-blue-600 font-medium">
                        <Icon name="lucide:wallet-cards" class="mr-2 h-5 w-5" />
                        <p class="">Payments</p>
                    </NuxtLink>
                    <NuxtLink to="/admin/account/mining" class="menu-item flex items-center px-3 py-2 rounded-md text-white hover:bg-blue-600 font-medium">
                        <Icon name="lucide:bar-chart-3" class="mr-2 h-5 w-5" />
                        <p class="">Mining Portal</p>
                    </NuxtLink>
                    <NuxtLink to="/admin/account/batch" class="menu-item flex items-center px-3 py-2 rounded-md text-white hover:bg-blue-600 font-medium">
                        <Icon name="lucide:layers" class="mr-2 h-5 w-5" />
                        <p class="">Payment Batch</p>
                    </NuxtLink>
                    <NuxtLink to="/admin/account/invoices" class="menu-item flex items-center px-3 py-2 rounded-md text-white hover:bg-blue-600 font-medium">
                        <Icon name="lucide:file-text" class="mr-2 h-5 w-5" />
                        <p class="">Invoices</p>
                    </NuxtLink>
                </nav>
                <nav v-if="mpesaUrl">
                    <div class="menu-item flex items-center px-3 py-2 rounded-md text-white font-medium">
                        <Icon name="lucide:smartphone-charging" class="mr-2 h-5 w-5" />
                        <p class="">Mpesa</p>
                    </div>
                    <nav class="sub-group">
                        <NuxtLink to="/admin/mpesa/requests" class="menu-item flex items-center px-3 py-2 rounded-md text-white hover:bg-blue-600 font-medium">
                            <Icon name="lucide:arrow-right-left" class="mr-2 h-5 w-5" />
                            <p class="">Requests</p>
                        </NuxtLink>
                    </nav>
                </nav>
                <NuxtLink v-if="aeonEnabled" class="menu-item flex items-center px-3 py-2 rounded-md text-white hover:bg-blue-600 font-medium" @click="navigateTo('/admin/account/aeon')">
                    <Icon name="lucide:zap" class="mr-2 h-5 w-5" />
                    <p class="">Aeon</p>
                </NuxtLink>
                <a
                    href="https://uptime.uatvend.co.za"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="menu-item flex items-center px-3 py-2 rounded-md text-white hover:bg-blue-600 font-medium"
                >
                    <Icon name="lucide:activity" class="mr-2 h-5 w-5" />
                    <p class="">Uptime Kuma</p>
                </a>
            </nav>
            <ul>
            </ul>
        </aside>
        <main class="">
            <header class="flex justify-between items-center py-2 px-4">
                <div></div>
                <MyUserMenu />
            </header>
            <div class="account-page-slot hide-scrollbar bg-gray-50 px-4 pt-2 pb-4">
                <slot />
            </div>
            <!-- Main content goes here -->
        </main>
    </div>
</template>
<script>
import {
    clearActAsCustomerPublicId,
    getLastActAsCustomerPublicId,
    setActAsCustomerPublicId,
} from '~/services/auth/session'

export default{
    methods: {
        goToLastCustomer() {
            // Get the last customer from localStorage or go to customer selection
            const lastCustomer = localStorage.getItem('lastCustomerId')
            const lastActAs = getLastActAsCustomerPublicId()
            if (lastCustomer) {
                if (lastActAs) {
                    setActAsCustomerPublicId(lastActAs)
                }
                this.$router.push(`/my/${lastCustomer}/dashboard`)
            } else {
                clearActAsCustomerPublicId()
                this.$router.push('/')
            }
        },
        goToCustomerSelection() {
            clearActAsCustomerPublicId()
            // Navigate to customer selection page
            this.$router.push('/')
        }
    },
    computed:{
        bgColor(){
            return `#${APP_BG_3?.replace('#', '') || '0c4a6e'}`
        },
        fontColor(){
            return `#${APP_FONT_COLOR_1?.replace('#', '') || 'ffffff'}`
        },
        mpesaUrl(){
            return MPESA_URL !== ""
        },
        aeonEnabled(){
            return AEON_CHECK === '1'
        }
    }

}
</script>
<style scoped>
:root {
    --header-height: 60px; /* Define the header height */
}

main {
    display: grid;
    grid-template-rows: auto 1fr;
    height: 100vh;
    min-height: 0;
    overflow: hidden;
}

.account-page-slot {
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    display: flex;
    flex-direction: column;
}
.grid-container {
    display: grid;
    grid-template-columns: 250px 1fr; /* Sidebar width and main content */ /* Adjusts to content height */
    height: 100vh; /* Full viewport height */
    overflow: hidden;
}

.sidebar {
    padding: 10px; /* Padding for sidebar content */
}

.hide-scrollbar::-webkit-scrollbar {
    display: none;
}
.hide-scrollbar {
    scrollbar-width: none; /* Firefox */
}
.menu-item{
    width: 100%;
    border-radius: 0.25rem;
    padding: 8px 10px;
    cursor: pointer;
    display: grid;
    grid-template-columns: auto 1fr; /* 1 part first column, 3 parts second column */
    gap:10px;
    align-items: center;
}

.logo-container{
    padding: 10px;
}
.sub-group{
    padding-left: 25px;
}
</style>
