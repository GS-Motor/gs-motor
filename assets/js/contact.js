document.addEventListener('DOMContentLoaded', function () {
  var params = new URLSearchParams(window.location.search);
  if (![...params.keys()].length) return;

  // Inquiry "service" value -> Contact "Reason for Contact" option text
  var reasonMap = {
    'restoration': 'Jeep Restoration',
    'custom-build': 'New Jeep Build',
    'sales': 'Vehicle Sales Enquiry',
    'service': 'Jeep Repair & Servicing'
  };

  function fill(id, value) {
    var el = document.getElementById(id);
    if (el && value) el.value = value;
  }

  fill('contact-name', params.get('name'));
  fill('contact-email', params.get('email'));
  fill('contact-message', params.get('message'));
  fill('contact-reason', reasonMap[params.get('service')]);

  // Optional: remove personal details from the address bar after filling
  history.replaceState(null, '', window.location.pathname);
});




// ---------- SEND FORM BY EMAIL ----------
(function () {
  var SERVICE_ID  = 'service_9ncx5a8';
  var TEMPLATE_ID = 'template_8d3vycg';
  var PUBLIC_KEY  = '5W3uelZNmDTubmEYs';

  emailjs.init({ publicKey: PUBLIC_KEY });

  var phoneInput = document.getElementById('contact-phone');
  var phoneError = document.getElementById('contact-phone-error');

  var iti = window.intlTelInput(phoneInput, {
    initialCountry: 'in',        // India selected by default
    separateDialCode: true,      // shows +91 next to the flag
    strictMode: true,            // blocks letters and extra digits while typing
    countrySearch: true          // lets users search the country list
  });

  var form   = document.getElementById('contact-form');
  var status = document.getElementById('contact-status');
  var button = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', function (e) {
    e.preventDefault(); // stop the page from reloading

    phoneError.textContent = '';

    // Phone is optional, but if the user typed one, it must be valid for the selected country
    if (phoneInput.value.trim() !== '' && !iti.isValidNumber()) {
      phoneError.textContent = 'Please enter a valid phone number for the selected country.';
      phoneInput.focus();
      return;
    }

    var data = {
      name:    form.elements['name'].value,
      email:   form.elements['email'].value,
      phone: phoneInput.value.trim() ? iti.getNumber() : 'Not provided',
      city:    form.elements['city'].value || 'Not provided',
      state:   form.elements['state'].value || 'Not provided',
      reason:  form.elements['reason'].value,
      message: form.elements['message'].value
    };

    button.disabled = true;
    status.textContent = 'Sending...';

    emailjs.send(SERVICE_ID, TEMPLATE_ID, data)
      .then(function () {
        status.textContent = 'Thank you! Your enquiry has been sent. We will get back to you soon.';
        form.reset();
      })
      .catch(function () {
        status.textContent = 'Sorry, something went wrong. Please try again or email us directly.';
      })
      .finally(function () {
        button.disabled = false;
      });
  });
})();