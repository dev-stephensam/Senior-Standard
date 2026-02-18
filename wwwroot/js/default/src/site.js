/*************************/
/* Site specific scripts */
/*************************/

$(function () {

    // button parent
    $('.button').each(function () {
        var parent = $(this).parent();

        if (parent.is('p')) {
            parent.addClass('button-parent');
        }
    });

    // navigation
    var nav = $('.header'),
        scrollUp = "scroll-up",
        scrollDown = "scroll-down",
        lastScroll = 0;

    $(window).scroll(function () {
        var currentScroll = $(window).scrollTop();

        if (currentScroll <= 0) {
            nav.removeClass(scrollUp);
            return;
        }

        if (currentScroll > lastScroll && !nav.hasClass(scrollDown)) {
            // down
            nav.removeClass(scrollUp);
            nav.addClass(scrollDown);
        } else if (currentScroll < lastScroll && nav.hasClass(scrollDown)) {
            // up
            nav.removeClass(scrollDown);
            nav.addClass(scrollUp);
        }

        lastScroll = currentScroll;
    });

    $('.header .hamburger').click(function () {
        $(this).toggleClass('is-active');
        $('.nav').toggleClass('active');
    });

    $('.action').each(function () {
        $(this).find('.action__item').each(function () {
            if (!$(this).children().length) {
                $(this).remove();
            }
        });

        if (!$(this).children().length) {
            $(this).hide();
        }
    });
});