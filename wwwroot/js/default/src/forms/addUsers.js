(function () {
    angular.module("River").controller('addUsersDirectoryCtrl', addUsersDirectoryCtrl);
    addUsersDirectoryCtrl.$inject = ['$document', '$q', '$filter', '$window', '$scope', '$http', '$timeout'];

    function addUsersDirectoryCtrl($document, $q, $filter, $window, $scope, $http, $timeout) {
        var vm = this;
        vm.user = [];
        vm.IsPageValid = isPageValid;
        vm.addUser = addUser;
        vm.Branches = [];

        function activate() {
            getMemberProfile()
                .then(function (response) {
                    if (response.data.branches) {
                        if (typeof response.data.branches === 'object' && !Array.isArray(response.data.branches)) {
                            Object.values(response.data.branches).forEach(function (branch) {
                                loadBranch(branch).then((data) => {
                                    branch.membershipNumber = data.data.membershipNumber;
                                    vm.Branches.push(branch);
                                })
                            });
                            vm.Branches.unshift({ entryId: response.data.entryId, companyName: response.data.companyName, membershipId: response.data.companyAdddressCity });
                        } else if (Array.isArray(response.data.branches)) {
                            response.data.branches.forEach(function (branch) {
                                loadBranch(branch).then((data) => {
                                    branch.membershipNumber = data.data.membershipNumber;
                                    vm.Branches.push(branch);
                                })

                            });
                            vm.Branches.splice(0, 0, { entryId: response.data.entryId, companyName: response.data.companyName, membershipId: response.data.companyAdddressCity });
                        }
                    } else {
                        vm.Branches.push({ entryId: response.data.entryId, companyName: response.data.companyName });
                    }

                }, function (response) {
                    vm.ContentLoadingMessage = response.data;
                }).then(() => {
                    vm.SelectedBranch = vm.Branches[0];
                });

        }

        activate();

        function getMemberProfile() {

            return $http.get('/api/pca-directory/member-listing');

        }

        function loadBranch(branch) {
            return $http.get('/api/pca-directory/branch-member-data' + (branch.entryId ? '?entryId=' + branch.entryId : ''));
        }

        function isPageValid() {
            var results = true;

            function validate(el, val, type) {

                if (!vm.Data || vm.Data.Data[val] == undefined || vm.Data.Data[val] === "") {
                    $(el).addClass('error');

                    results = false;
                    return;
                }

                var value = vm.Data.Data[val].replace(/_|-/g, '');

                if (type == "number" && value.length !== 11 || type == "email" && !value.toLowerCase().match(
                    /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
                ) || type == "postcode" && !value.toLowerCase().match(/^[a-z]{1,2}\d[a-z\d]?\s*\d[a-z]{2}$/i)) {
                    $(el).addClass('error');

                    results = false;
                    return;
                }

                $(el).removeClass('error');

                return value;
            }

            validate('.first-name', 'Firstname', 'text');
            validate('.surname', 'Surname', 'text');
            validate('.email', 'Email', 'email');
            validate('.phone', 'Phone', 'number');
            validate('.role', 'Role1', 'text');
            validate('.password', 'Password', 'password');

            return results;
        }

        function addUser() {
            if (vm.IsPageValid()) {
                showMessageOverlay('Adding user.....');
                var data = vm.Data.Data;
                debugger;
                vm.Data.Data.Organisation = vm.SelectedBranch.entryId;

                //send of data via api
                var postData = angular.extend({}, vm.Data.Data);

                return $http.post('/api/pca-profile/add-user', postData)
                    .then((resp) => {
                        if (resp.data != null && resp.data.data.length > 0) {
                            debugger;
                            if (resp.data.data[0].code === "SUCCESS") {
                                var msg = resp.data.data[0].message;
                                Swal.fire({
                                    position: 'top-end',
                                    icon: 'success',
                                    title: msg,
                                    showConfirmButton: false,
                                    timer: 2500
                                });
                            }
                            window.location.href = "/members-area/manage-users";
                        }
                        else {
                            vm.Message = "Record failed to save!";
                        }
                    }).then(() => {
                        vm.Data.Data = [];
                        hideMessageOverlay();
                    });

                console.log({ data });
            }
        }
    }
})();