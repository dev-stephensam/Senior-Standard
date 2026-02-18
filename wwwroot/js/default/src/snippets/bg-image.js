/***********************************/
/* Set images as background images */
/***********************************/
$(function () {
    $('.js--bg-image').each(function () {
        if ($(this).find('img').length) {
            var imgSrc = $(this).find('img').attr('src');
            var cleanImg = imgSrc.replace(/ /g, '%20');
            $(this).find('img').hide();
            $(this).css('background-image', 'url(' + cleanImg + ')');
        }
    });
});