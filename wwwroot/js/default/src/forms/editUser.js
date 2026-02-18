(function () {
    angular.module("River").requires.push('angularUtils.directives.dirPagination');
    angular.module("River").controller('editUsersDirectoryCtrl', editUsersDirectoryCtrl);
    editUsersDirectoryCtrl.$inject = ['$scope', '$http'];

    function editUsersDirectoryCtrl($scope, $http) {
        var vm = this;
        vm.saveUser = saveUser;

        function activate() {
            showMessageOverlay('Loading user details ...');
            var searchParam = new URLSearchParams(window.location.search),
                id = searchParam.get("id");

            if (id == null) {
                window.location.href = "/users";
            } else {
                $http.get('/api/pca-profile/get-user/' + id).then(function (response) {
                    if (response.data.length > 0) vm.user = response.data[0];
                }).then(() => { hideMessageOverlay(); });
            }
        }

        activate();

        function saveUser() {
            showMessageOverlay('Updating user.....');
            var data = vm.user,
                postData = angular.extend({}, vm.user);

            return $http.post('/api/pca-profile/save-user', postData)
                .then((resp) => {
                    if (resp.data.data[0].code === "SUCCESS") {
                        vm.Message = "Record saved!";
                    }
                    else {
                        vm.Message = "Record failed!";
                    }
                }).then(() => {
                    activate();
                    hideMessageOverlay();
                });

            console.log({ data });
        }
    }
})();