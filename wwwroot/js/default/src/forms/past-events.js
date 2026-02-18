(function () {
    angular.module("River").controller("pastEventsController", pastEventsController)
    pastEventsController.$inject = ['$filter', '$http',];

    function pastEventsController($filter, $http) {
        var vm = this;
        vm.pastEvents = [];

        function activate() {
            loadMyEvents();
        }

        function loadMyEvents() {
            showMessageOverlay("Loading...");
            vm.pastEvents.length = 0;
            $http.get('/api/eventservice/getpastevents')
                .then(function (response) {
                    if (response.data) {
                        vm.pastEvents = angular.extend(response.data);
                        console.log(vm.pastEvents);
                    }
                })
                .finally(function () {
                    hideMessageOverlay();
                });
        }

        activate();
    }
})();