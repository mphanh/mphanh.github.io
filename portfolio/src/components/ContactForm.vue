<template>
  <div class="form-container">
    <form @submit.prevent="submitForm" id="contact-form">
      <p>
        Submitting opens your email app with the message filled in. Review and
        send it there.
      </p>
      <p>
        You can also email me directly:
        <a :href="`mailto:${contactEmail}`">{{ contactEmail }}</a>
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
      <input type="submit" value="SUBMIT" />
      <p class="form-status" role="status" aria-live="polite">
        {{ statusMessage }}
      </p>
    </form>
  </div>
</template>

<script>
const CONTACT_EMAIL = "mpa1998.ma@gmail.com";

export default {
  data() {
    return {
      contactEmail: CONTACT_EMAIL,
      statusMessage: "",
      formData: {
        name: "",
        email: "",
        text: "",
      },
    };
  },
  methods: {
    submitForm() {
      const name = this.formData.name.trim();
      const email = this.formData.email.trim();
      const text = this.formData.text.trim();

      if (!name || !email || !text) {
        this.statusMessage = "Please complete all fields before submitting.";
        return;
      }

      const subject = encodeURIComponent("Portfolio contact");
      const body = encodeURIComponent(`From: ${name} (${email})\n\n${text}`);
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
      this.statusMessage =
        "Your email app should open with the message. Review and send it there.";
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
