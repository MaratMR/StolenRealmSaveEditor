const toastEl = document.getElementById('liveToast');
const toastBootstrap = bootstrap.Toast.getOrCreateInstance(toastEl);

toastBootstrap.hide();

function showToast(title, msg) {
    toastEl.querySelector('.toast-title').innerHTML = title;
    toastEl.querySelector('.toast-body').innerHTML = msg;
    toastBootstrap.show();
}
