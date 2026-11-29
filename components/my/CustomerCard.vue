
<template>
    <Card class="p-2 m-2">
        <p class="font-bold">
            {{ title }}
        </p>
        <p v-if="subtitle">{{ subtitle }}</p>
        <p>
            {{ customer.id }}
        </p>
    </Card>

</template>
<script>
export default{
    props:{
        customer: Object
    },
    computed: {
        title() {
            const d = (this.customer?.description || '').trim()
            if (d) return d
            const name = [this.customer?.firstname, this.customer?.surname].filter(Boolean).join(' ').trim()
            if (name) return name
            return `Customer #${this.customer?.id ?? ''}`
        },
        subtitle() {
            const name = [this.customer?.firstname, this.customer?.surname].filter(Boolean).join(' ').trim()
            const d = (this.customer?.description || '').trim()
            // Only show name line when description is the title and name adds info
            if (d && name && name !== d) return name
            return ''
        }
    },
}
</script>