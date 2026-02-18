(function () {
    angular.module("River").controller("myEventsController", myEventsController);
    myEventsController.$inject = ['$filter', 'eventsService'];

    function myEventsController($filter, eventsService) {
        var vm = this;
        vm.pastEvents = [];
        vm.upcomingEvents = [];
        vm.eventBookings = [];
        vm.addBookingToCart = addBookingToCart;

        function activate() {
            loadMyEvents();
        }

        function loadMyEvents() {
            showMessageOverlay("Loading...");
            vm.pastEvents.length = 0;
            vm.upcomingEvents.length = 0;
            vm.eventBookings.length = 0;
            eventsService.getUserEvents()
                .then(function (eventInfo) {
                    vm.pastEvents = angular.extend(eventInfo.pastEvents);
                    vm.upcomingEvents = angular.extend(eventInfo.upcomingEvents);
                    vm.eventBookings = angular.extend(eventInfo.eventBookings);
                })
                .finally(function () {
                    hideMessageOverlay();
                });
        }

        function addBookingToCart() {
            var selectedBookings = $filter('filter')(vm.eventBookings, { checked: true });

            if (selectedBookings.length === 0) {
                alert('Select at least one outstanding item to pay');
                return;
            }

            var bookingIds = [];
            angular.forEach(selectedBookings, function (item, index) {
                bookingIds.push(item.bookingReference);
            });
            showMessageOverlay("Loading...")
            eventsService.addItemsToCart(bookingIds)
                .then(function (response) {
                    var cartUrl = $('input[id$=hdnCartUrl]').val();
                    if (cartUrl) {
                        window.location.href = cartUrl;
                    }
                }, function (error) {
                    alert(error);
                })
                .finally(function () {
                    hideMessageOverlay();
                });
        }

        activate();
    }

})();