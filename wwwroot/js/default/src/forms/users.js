(function () {
    angular.module("River").requires.push('angularUtils.directives.dirPagination');
    angular.module("River").controller('usersDirectoryCtrl', usersDirectoryCtrl);   
    usersDirectoryCtrl.$inject = ['$document', '$q', '$filter', '$window', '$scope', '$http', '$timeout'];
    

    function usersDirectoryCtrl($document, $q, $filter, $window, $scope, $http, $timeout) {
        var vm = this;
        vm.userRoles = [];
        vm.queryBy = '$';
        vm.editUser = editUser;
        vm.clearUser = removeUser;
        vm.working = null;
        vm.Branches = [];

        function activate() {
            showMessageOverlay('Loading Users ...');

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
                })
                .then(() => {
                    getAllUsers()
                        .then(function (res) {

                            if (res != null && res.data.length > 0) {

                                vm.Data = res.data;

                                vm.users = vm.Data;



                                vm.users.forEach(i => vm.userRoles.push(i.Role1));
                                vm.userRoles = vm.userRoles.reduce(function (a, b) {
                                    if (a.indexOf(b) < 0) a.push(b);
                                    return a;
                                }, []);

                                console.log('data', vm);

                            }
                            else {
                                hideMessageOverlay();
                                return;
                            }

                        }).then(() => {
                            vm.SelectedBranch = vm.Branches[0];
                            hideMessageOverlay();
                        });
                });

        }


        activate();

        //

        function getMemberProfile() {

            return $http.get('/api/pca-directory/member-listing');

        }

        function loadBranch(branch) {
            return $http.get('/api/pca-directory/branch-member-data' + (branch.entryId ? '?entryId=' + branch.entryId : ''));
        }

        function getAllUsers() {

            return $http.get('/api/pca-profile/get-users');

        }

        function editUser(user) {

            if (user != null) {

                var url = "/members-area/edit-user?id=" + user.id;

                window.location.href = url;
            }
            console.log(user);
        }

        function removeUser(user) {
            debugger;

            Swal.fire({
                title: 'Are you sure you want to remove this user?',
                text: "You won't be able to revert this!",
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#3085d6',
                cancelButtonColor: '#d33',
                confirmButtonText: 'Yes, delete it!'
            }).then((result) => {
                if (result.isConfirmed) {
                    debugger;
                    let removeUserRequest = clearUser(user)
                        .then((response) => {
                            let responseData = response.data;
                            if (responseData) {
                                if (responseData.data[0].code == "SUCCESS") {
                                    Swal.fire(
                                        'Removed!',
                                        'User removed successfully.',
                                        'success'
                                    );
                                    activate();
                                } else {
                                    Swal.fire({
                                        icon: 'error',
                                        title: 'Oops...',
                                        text: 'We are currently experiencing a high volume of traffic and have not been able to complete your request. Please try again later.'
                                    })
                                }

                            } else {
                                Swal.fire({
                                    icon: 'error',
                                    title: 'Oops...',
                                    text: 'We are currently experiencing a high volume of traffic and have not been able to complete your request. Please try again later.'
                                })
                            }
                        });

                } else {
                    Swal.fire(
                        'Cancelled!',
                        'User is safe!',
                        'error'
                    )
                }
            });




        }

        function clearUser(user) {
            var data = user;

            var postData = angular.extend({}, data);

            return $http.post('/api/pca-profile/remove-user', postData);
        }

        function loadBranchUsers(entryId) {
            showMessageOverlay("Loading...");
            return $http.get('/api/pca-profile/get-branch-users' + (entryId ? '?entryId=' + entryId : ''))
                .then(function (res) {
                    if (res.data != null && res.data.length > 0) {

                        vm.Data = res.data;

                        vm.users = vm.Data;

                        vm.users.forEach(i => vm.userRoles.push(i.Role));
                        vm.userRoles = vm.userRoles.reduce(function (a, b) {
                            if (a.indexOf(b) < 0) a.push(b);
                            return a;
                        }, []);

                        console.log('data', vm);

                    }
                    else {
                        vm.Data = null;
                        vm.users = vm.Data;
                        hideMessageOverlay();
                        return;
                    }
                    hideMessageOverlay();
                })
        }

        $scope.$watch('vm.SelectedBranch', function (data, oldData) {

            if (!data) {
                return;
            }
            if (oldData && data.entryId === oldData.entryId) {
                return;
            }

            loadBranchUsers(data.entryId);
        });
    }

    
})();