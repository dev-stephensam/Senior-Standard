/**********************************************/
/* Create accordions and enable interactivity */
/**********************************************/

$(function () {
    $('body').on('click', '.accordion__header', function () {
        $(this).parent().toggleClass('accordion--open').find('.accordion__content').slideToggle();
    });

    //WYSIWIG accordion
    $('body').on('click', '.accordion-header', function () {
        $(this).toggleClass('accordion--open').find('+ .accordion-content').slideToggle();
    });

    $('.accordion-header.accordion--open').find('+ .accordion-content').slideToggle();

    //Events accordions
    if (!$('.events .module-detail').hasClass("module-detail-trainingpackage") && screen.width > 1024) {
        $('.events .module-detail .accordion-header').first().addClass('accordion--open').find('+ .accordion-content').slideToggle();;
    }
});