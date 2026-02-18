(function () {
    angular.module('River', ['angularUtils.directives.dirPagination']).controller('manageUsersDirectoryCtrl', manageUsersDirectoryCtrl);
    manageUsersDirectoryCtrl.$inject = ['$document', '$q', '$filter', '$window', '$scope', '$http', '$timeout'];

    function manageUsersDirectoryCtrl($document, $q, $filter, $window, $scope, $http, $timeout) {
        var vm = this;
        vm.clearUser = clearUser;

        function activate() {
            showMessageOverlay('Loading Users...');
            getUsers();
        }

        function getUsers() {
            vm.users = [ //(dummy content example), replace this 
                {
                    "name": "Mary Johnson",
                    "email": "mary.johnson@propertycare.org",
                    "role": "Member",
                    "phone": "07481728391"
                }
            ];
            hideMessageOverlay();
        }

        activate();

        //

        function clearUser(user) {
            console.log(user);
        }
    }
})();