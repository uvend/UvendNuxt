<template>
    <div class="main-grid">
        <div class="bg-image">
            <MyLogo />
        </div>
        <div class="profile-grid flex h-full">
            <div class="flex justify-between py-2 px-4">
                <div></div>
                <MyUserMenu />
            </div>
            <div class="p-20 h-full w-[500px]">
                <div class="flex items-center gap-2 mt-20 mb-8">
                    <Icon name="lucide:search" />
                    <Input type="text" v-model="search" class="focus-visible:ring-0 border-0" placeholder="Search"/>
                </div>
                <div class="">
                    <AdminVendeaseAdminSessionBanner />
                    <p v-if="listError" class="mb-3 text-sm text-red-600">{{ listError }}</p>
                    <MySkeletenCardList v-if="isLoading && hasVendeaseToken" :columns="1"/>
                    <div v-else-if="hasVendeaseToken" class="customer-container hide-scrollbar">
                        <MyCustomerCard class="my-2 cursor-pointer" v-for="customer in customers" :customer="customer" @click="openCustomer(customer)"/>
                        <p v-if="!customers.length" class="text-sm text-gray-500 mt-4">No customers found</p>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>
<script>
import { debounce } from 'lodash'
import { listAdminCustomers, vendeaseErrorMessage } from '~/services/customer'
import {
    isAdminSession,
    getVendeaseAccessToken,
    resolveCustomerPublicId,
    setActAsCustomerPublicId,
    clearActAsCustomerPublicId,
} from '~/services/auth/session'
export default {
    data() {
        return {
            customers: [],
            isLoading: true,
            search: '',
            listError: '',
        }
    },
    mounted() {
        // Customer selection is outside the portal — never keep act-as armed here.
        clearActAsCustomerPublicId()
        this.getCustomers()
    },
    methods: {
        openCustomer(customer) {
            // Numeric route id may remain for Vue; vendease act-as needs the public id.
            const routeId = customer?.id
            const publicId = resolveCustomerPublicId(customer)
            if (isAdminSession()) {
                if (!publicId) {
                    console.error('Customer row is missing a public id for X-Act-As-Customer')
                    return
                }
                setActAsCustomerPublicId(publicId)
            } else {
                clearActAsCustomerPublicId()
            }
            return navigateTo(`/my/${routeId}/dashboard`)
        },
        async getCustomers() {
            this.isLoading = true
            this.listError = ''
            try {
                if (!getVendeaseAccessToken()) {
                    this.customers = []
                    return
                }
                const trimmed = String(this.search || '').trim()
                const result = await listAdminCustomers({
                    page: 1,
                    limit: 100,
                    ...(trimmed ? { q: trimmed } : {}),
                })
                this.customers = result.items
            } catch (error) {
                console.error('Error fetching customers:', error)
                this.customers = []
                this.listError = vendeaseErrorMessage(error)
            } finally {
                this.isLoading = false
            }
        }
    },
    computed: {
        hasVendeaseToken() {
            return Boolean(getVendeaseAccessToken())
        },
    },
    watch: {
        search: {
            handler: debounce(function (newVal, oldVal) {
                if (newVal !== oldVal) {
                    this.getCustomers()
                }
            }, 400),
            immediate: false
        }
    }
}
</script>
<style scoped>
.bg-image {
    background-image: url('/assets/css/login/Background.jpg');
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
    transition: background-image 0.3s;
}
.main-grid {
    display: grid;
    grid-template-columns: 2fr 1fr;
}
.customer-container {
    height: 300px;
    overflow: scroll;
}
.search-input {
    margin: 20px auto;
    border: 0;
}
.search-input:focus-visible {
    border: 0;
}
.profile-grid {
    display: grid;
    grid-template-rows: min-content auto;
    overflow: hidden;
    height: calc(100vh);
}
.customer-container {
    overflow-y: scroll;
    height: calc(100vh - 50px);
}

.logo-container img {
    padding: 10px;
    width: 230px;
}
</style>