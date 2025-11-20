<template>
  <v-app>
    <v-main>
      <v-container>
        <users-table />
      </v-container>
    </v-main>
  </v-app>
</template>

<script>
import UsersTable from './components/UsersTable.vue';
export default {
  components: { UsersTable },
};
</script>
