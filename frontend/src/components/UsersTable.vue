<template>
  <div>
    <v-card>
      <v-card-title>
        Users
        <v-spacer />
        <v-text-field v-model="filters.global" append-icon="mdi-magnify" label="Search" @input="fetchUsers"/>
      </v-card-title>
      <v-data-table
        :headers="headers"
        :items="users"
        :options.sync="options"
        :server-items-length="total"
        :loading="loading"
        :items-per-page="25"
        :search="filters.global"
        class="elevation-1"
      >
        <template v-slot:item.action="{ item }">
          <v-btn small @click="openEdit(item)">Edit</v-btn>
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="editDialog" max-width="600">
      <v-card>
        <v-card-title>Edit User</v-card-title>
        <v-card-text>
          <v-text-field label="Name" v-model="edited.name" />
          <v-text-field label="Email" v-model="edited.email" />
          <v-text-field label="City" v-model="edited.city" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text @click="closeEdit">Cancel</v-btn>
          <v-btn color="primary" @click="saveEdit">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  data() {
    return {
        users: [],
        total: 0,
        loading: false,
        options: {},
        headers: [
          { text: 'Name', value: 'name' },
          { text: 'Email', value: 'email' },
          { text: 'City', value: 'city' },
          { text: 'Action', value: 'action', sortable: false },
        ],
        filters: { global: '' }, // single global search applied server-side
        editDialog: false,
        edited: {}, // object holding the user being edited
    };
  },
  watch: {
    options: {
      handler() {
        this.fetchUsers();
      },
      deep: true,
    },
  },
  methods: {
    // Fetch the current page of users from the backend.
    async fetchUsers() {
      this.loading = true;
      const page = this.options.page || 1;
      const perPage = this.options.itemsPerPage || 25;

      const params = { page, perPage };
      if (this.filters.global) {
        // apply the same search text to name, email and city
        params.name = this.filters.global;
        params.email = this.filters.global;
        params.city = this.filters.global;
      }

      try {
        const base = process.env.VUE_APP_API_BASE || 'http://localhost:3000';
        const resp = await axios.get(`${base}/api/users`, { params });
        this.users = resp.data.data || [];
        this.total = resp.data.total || 0;
      } catch (err) {
        console.error('Failed to fetch users:', err);
        // Minimal user feedback during evaluation — keep it simple
        alert('Unable to load users. See console for details.');
      } finally {
        this.loading = false;
      }
    },
    openEdit(user) {
      this.edited = { ...user };
      this.editDialog = true;
    },
    closeEdit() {
      this.editDialog = false;
      this.edited = {};
    },
    // Save changes to the backend
    async saveEdit() {
      if (!this.edited || !this.edited.uuid) {
        alert('Invalid user — cannot save.');
        return;
      }

      try {
        const base = process.env.VUE_APP_API_BASE || 'http://localhost:3000';
        await axios.put(`${base}/api/users/${this.edited.uuid}`, {
          name: this.edited.name,
          email: this.edited.email,
          city: this.edited.city,
        });
        await this.fetchUsers();
        this.editDialog = false;
      } catch (err) {
        console.error('Failed to save user:', err);
        alert('Failed to save changes. See console for details.');
      }
    },
  },
  mounted() {
    this.options = { page: 1, itemsPerPage: 25 };
    this.fetchUsers();
  },
};
</script>
