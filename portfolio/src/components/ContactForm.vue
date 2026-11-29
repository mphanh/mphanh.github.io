<template>
  <div class="form-container">
    <form
      id="contact-form"
      :aria-busy="isSubmitting"
      @submit.prevent="submitForm"
    >
      <p>
        Messages are sent to me through Amazon SES. Please don't
        include sensitive information.
      </p>
      <p>
        You can also email me directly:
        <strong>{{ contactEmail }}</strong>
      </p>
      <input
        name="name"
        type="text"
        v-model="formData.name"
        class="feedback-input"
        placeholder="Name"
        autocomplete="name"
        maxlength="100"
        required
      />
      <input
        name="email"
        type="email"
        v-model="formData.email"
        class="feedback-input"
        placeholder="Email"
        autocomplete="email"
        maxlength="254"
        required
      />
      <textarea
        name="text"
        class="feedback-input"
        v-model="formData.text"
        placeholder="Comment"
        maxlength="1500"
        required
      ></textarea>
      <input
        type="submit"
        :value="isSubmitting ? 'SENDING...' : 'SUBMIT'"
        :disabled="isSubmitting"
      />
      <p class="form-status" role="status" aria-live="polite">
        {{ statusMessage }}
      </p>
    </form>
  </div>
</template>

<script>
const CONTACT_EMAIL = "mpa1998.ma@gmail.com";
const contactApiUrl = process.env.VUE_APP_CONTACT_API_URL;

export default {
  data() {
    return {
      contactEmail: CONTACT_EMAIL,
      isSubmitting: false,
      statusMessage: "",
      formData: {
        name: "",
        email: "",
        text: "",
      },
    };
  },
  methods: {
    async submitForm() {
      if (this.isSubmitting) {
        return;
      }

      const name = this.formData.name.trim();
      const email = this.formData.email.trim();
      const text = this.formData.text.trim();

      if (!name || !email || !text) {
        this.statusMessage = "Please complete all fields before submitting.";
        return;
      }

      if (!contactApiUrl) {
        this.statusMessage =
          "The contact form is not configured yet. Please email me directly.";
        return;
      }

      this.isSubmitting = true;
      this.statusMessage = "Sending your message...";

      try {
        const response = await fetch(contactApiUrl, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name,
            email,
            message: text,
          }),
        });

        if (!response.ok) {
          throw new Error(`Contact API returned HTTP ${response.status}`);
        }

        this.formData = { name: "", email: "", text: "" };
        this.statusMessage = "Your message was submitted successfully.";
      } catch (error) {
        console.error("Contact form submission failed:", error);
        this.statusMessage =
          "Unable to send your message. Please email me directly instead.";
      } finally {
        this.isSubmitting = false;
      }
    },
  },
};
</script>

<style scoped>
@import url(https://fonts.googleapis.com/css?family=Montserrat:400,700);

.form-container {
  background-color: #7fa5ec;
  width: 60%;
  margin: auto;
  border-radius: 25px;
  box-shadow: rgba(0, 0, 0, 0.24) 0px 3px 8px;
}

form {
  max-width: 420px;
  margin: auto;
  padding: 50px;
}

p {
  font-size: 1rem;
  color: #fbeee0;
}

.form-status {
  min-height: 1.25rem;
}

.feedback-input {
  color: white;
  font-family: Helvetica, Arial, sans-serif;
  font-weight: 500;
  font-size: 18px;
  border-radius: 5px;
  line-height: 22px;
  background-color: transparent;
  border: 2px solid #fbeee0;
  transition: all 0.3s;
  padding: 13px;
  margin-bottom: 15px;
  width: 100%;
  box-sizing: border-box;
  outline: 0;
}

.feedback-input:focus {
  border: 2px solid #fbeee0;
}

.feedback-input::placeholder {
  color: #fff;
}

textarea {
  height: 150px;
  line-height: 150%;
  resize: vertical;
}

[type="submit"] {
  font-family: "Montserrat", Arial, Helvetica, sans-serif;
  width: 100%;
  background: #fbeee0;
  border-radius: 5px;
  border: 0;
  cursor: pointer;
  color: #7fa5ec;
  font-size: 24px;
  padding-top: 10px;
  padding-bottom: 10px;
  transition: all 0.3s;
  margin-top: -4px;
  font-weight: 700;
}
[type="submit"]:hover {
  background: #fff;
}

[type="submit"]:disabled {
  cursor: wait;
  opacity: 0.7;
}

@media screen and (max-width: 800px) {
  .form-container {
    width: 95%;
  }
  form {
    padding: 20px;
    width: 80%;
  }
}
</style>
