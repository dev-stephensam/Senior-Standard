/**********************/
/* Toggle share links */
/**********************/
$(document).ready(function () {
    $('body').on('click', '.share-links__icon--social', function () {
        $('.share-links__social').toggleClass("share-links__social--open");
    });
});